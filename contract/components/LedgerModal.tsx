
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, Ledger, LedgerExpense, LedgerStatus, GovPage } from '../types';
import { formatCurrency, formatDate, getYesterdayDateString } from '../utils/formatters';
import { useKeyboardEntry } from '../hooks/useKeyboardEntry';
import { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';

interface LedgerModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    ledgerToEdit?: Ledger | null;
    initialDate?: string;
    setActivePage?: (page: GovPage) => void;
}

const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

type TempExpense = Partial<LedgerExpense> & { 
    tempId: string; 
    category: string; 
    title: string; 
    amount: number; 
    date: string;
};

interface SupervisorSession {
    id?: string;
    supervisorId: string;
    openingBalance: string;
    credit: string;
    creditSource: string;
    cost: string;
    notes: string;
    expenses: TempExpense[];
    carryoverTooltip: string;
    originalSupId: string;
    originalDate: string;
}

const DailyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><circle cx="18" cy="18" r="3"/><path d="m18 16 .5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5Z"/></svg>;

export const LedgerModal: React.FC<LedgerModalProps> = ({ isOpen, onClose, appState, project, ledgerToEdit: propLedgerToEdit, initialDate, setActivePage }) => {
    const { state, upsertLedger, getLastClosingBalanceForSupervisor, deleteLedgers } = appState;

    const containerRef = useRef<HTMLDivElement>(null);
    const expenseTitleRef = useRef<HTMLInputElement>(null);

    const [date, setDate] = useState('');
    const [sessions, setSessions] = useState<SupervisorSession[]>([]);
    const [activeSessionIndex, setActiveSessionIndex] = useState(0);

    const isEditMode = sessions.some(s => !!s.id);

    // Default category for backend compatibility
    const defaultCategory = state.ledger_expense_categories[0] || 'General';
    
    // For new expense row
    const [newExpTitle, setNewExpTitle] = useState('');
    const [newExpAmount, setNewExpAmount] = useState('');

    const [isSaving, setIsSaving] = useState(false);

    const createEmptySession = (overrides: Partial<SupervisorSession> = {}): SupervisorSession => ({
        supervisorId: '',
        openingBalance: '0',
        credit: '',
        creditSource: '',
        cost: '0',
        notes: '',
        expenses: [],
        carryoverTooltip: '',
        originalSupId: '',
        originalDate: '',
        ...overrides
    });

    // --- Initialization Logic ---
    useEffect(() => {
        if (isOpen) {
            const targetDate = propLedgerToEdit 
                ? propLedgerToEdit.date.split('T')[0] 
                : (initialDate ? initialDate.split('T')[0] : getYesterdayDateString());
            
            setDate(targetDate);

            // Find all ledgers for this date and project
            const existingLedgers = state.ledgers.filter(l => 
                l.project_id === project.id && 
                l.date.split('T')[0] === targetDate
            );

            if (existingLedgers.length > 0) {
                const loadedSessions = existingLedgers.map(l => {
                    const relatedExpenses = state.ledger_expenses
                        .filter(e => e.ledger_id === l.id)
                        .map(e => ({ ...e, tempId: e.id }));
                    
                    return {
                        id: l.id,
                        supervisorId: l.supervisor_id || '',
                        openingBalance: String(l.opening_balance),
                        credit: l.credit > 0 ? String(l.credit) : '',
                        creditSource: '', // Reset source on edit
                        cost: String(l.cost || 0),
                        notes: l.notes || '',
                        expenses: relatedExpenses,
                        carryoverTooltip: '',
                        originalSupId: l.supervisor_id || '',
                        originalDate: l.date.split('T')[0]
                    };
                });
                setSessions(loadedSessions);
            } else {
                setSessions([createEmptySession({ originalDate: targetDate })]);
            }

            setActiveSessionIndex(0);
            setNewExpTitle('');
            setNewExpAmount('');
        }
    }, [isOpen, propLedgerToEdit, initialDate, project.id, state.ledgers, state.ledger_expenses]);

    // Supervisor Carryover Logic for each session
    useEffect(() => {
        sessions.forEach((session, index) => {
            const isEdit = !!session.id;
            const hasChangedContext = isEdit && (session.supervisorId !== session.originalSupId || date !== session.originalDate);
            const shouldCalculate = !isEdit || hasChangedContext;

            if (shouldCalculate && session.supervisorId) {
                const lastBalanceInfo = getLastClosingBalanceForSupervisor(session.supervisorId, date);
                if (lastBalanceInfo) {
                    const projectName = state.projects.find(p => p.id === lastBalanceInfo.project_id)?.name || 'Unknown Project';
                    const newBalance = String(lastBalanceInfo.amount);
                    const newTooltip = `Auto-filled from last closing balance of ${formatCurrency(lastBalanceInfo.amount)} (${projectName}, ${formatDate(lastBalanceInfo.date)}).`;
                    
                    if (session.openingBalance !== newBalance || session.carryoverTooltip !== newTooltip) {
                        setSessions(prev => {
                            const next = [...prev];
                            next[index] = { ...next[index], openingBalance: newBalance, carryoverTooltip: newTooltip };
                            return next;
                        });
                    }
                } else {
                    if (session.openingBalance !== '0' || session.carryoverTooltip !== 'No prior closing balance found before this date.') {
                        setSessions(prev => {
                            const next = [...prev];
                            next[index] = { ...next[index], openingBalance: '0', carryoverTooltip: 'No prior closing balance found before this date.' };
                            return next;
                        });
                    }
                }
            }
        });
    }, [date, getLastClosingBalanceForSupervisor, state.projects, sessions]);

    const activeSession = sessions[activeSessionIndex] || createEmptySession();

    // Calculations for active session
    const totalCredit = (parseFloat(activeSession.openingBalance) || 0) + (parseFloat(activeSession.credit) || 0);
    const expensesTotal = activeSession.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const closingBalance = totalCredit - (expensesTotal + (parseFloat(activeSession.cost) || 0));

    const updateActiveSession = (updates: Partial<SupervisorSession>) => {
        setSessions(prev => {
            const next = [...prev];
            next[activeSessionIndex] = { ...next[activeSessionIndex], ...updates };
            return next;
        });
    };

    const handleAddExpense = () => {
        const amount = parseFloat(newExpAmount);
        if (!newExpTitle.trim() || !amount || amount <= 0) return;
        
        const newExpense = {
            tempId: `temp_${Date.now()}_${Math.random()}`,
            date: date,
            category: defaultCategory,
            title: newExpTitle.trim(),
            amount,
        };

        updateActiveSession({
            expenses: [...activeSession.expenses, newExpense]
        });

        setNewExpTitle('');
        setNewExpAmount('');
        if (expenseTitleRef.current) expenseTitleRef.current.focus();
    };
    
    const handleRemoveExpense = (item: TempExpense) => {
        updateActiveSession({
            expenses: activeSession.expenses.filter(e => e.tempId !== item.tempId)
        });
    };
    
    const handleDuplicateExpense = (item: TempExpense) => {
        setNewExpTitle(item.title);
        setNewExpAmount(String(item.amount));
        if (expenseTitleRef.current) expenseTitleRef.current.focus();
    };
    
    const handleEditExpense = (item: TempExpense) => {
        handleRemoveExpense(item);
        handleDuplicateExpense(item);
    };

    const handleSubmit = async () => {
        setIsSaving(true);
        
        try {
            for (const session of sessions) {
                if (!session.supervisorId && session.expenses.length === 0 && !session.credit) continue;

                const finalNotes = session.creditSource.trim() 
                    ? `Credit From: ${session.creditSource}. ${session.notes}` 
                    : session.notes;

                const ledgerCore = {
                    id: session.id,
                    project_id: project.id,
                    date: date,
                    supervisor_id: session.supervisorId || null,
                    opening_balance: parseFloat(session.openingBalance) || 0,
                    credit: parseFloat(session.credit) || 0,
                    cost: parseFloat(session.cost) || 0,
                    notes: finalNotes,
                    status: LedgerStatus.APPROVED,
                    created_by: 'user_1',
                };

                const finalExpenses = session.expenses.map(e => {
                    const isNew = e.tempId && e.tempId.startsWith('temp_');
                    return {
                        id: isNew ? undefined : e.tempId,
                        category: e.category,
                        title: e.title,
                        amount: e.amount,
                        date: date
                    };
                });

                await upsertLedger(ledgerCore as any, finalExpenses);
            }
            onClose();
        } catch (error) {
            console.error("Error saving ledgers:", error);
        } finally {
            setIsSaving(false);
        }
    };
    
    useKeyboardEntry(containerRef, {
        onAdd: handleAddExpense,
        onSubmit: handleSubmit,
        onClose: onClose,
        onDelete: handleRemoveExpense,
        onDuplicate: handleDuplicateExpense,
        onEdit: handleEditExpense,
        listItems: activeSession.expenses
    });

    const handleAddSecondSupervisor = () => {
        if (sessions.length < 2) {
            setSessions(prev => [...prev, createEmptySession({ originalDate: date })]);
            setActiveSessionIndex(1);
        }
    };

    const handleRemoveSession = async (index: number) => {
        const session = sessions[index];
        if (session.id) {
            if (window.confirm("Are you sure you want to delete this supervisor's ledger entry?")) {
                await deleteLedgers([session.id]);
            } else {
                return;
            }
        }
        
        setSessions(prev => {
            const next = prev.filter((_, i) => i !== index);
            if (next.length === 0) return [createEmptySession({ originalDate: date })];
            return next;
        });
        setActiveSessionIndex(0);
    };
    
    const inputClasses = "w-full text-sm font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/20 focus:bg-white dark:focus:bg-gray-800 transition-all";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={isEditMode ? `Edit Ledger: ${formatDate(date)}` : `New Ledger Entry: ${formatDate(date)}`} fullScreen
                footer={
                    <div className="flex items-center justify-between w-full max-w-[1600px] mx-auto px-4">
                        <div className="hidden sm:flex items-center gap-6 text-xs text-gray-400 font-bold uppercase tracking-widest">
                            <div className="flex items-center gap-2">
                                <span className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Ctrl + Enter</span>
                                <span>Save</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Esc</span>
                                <span>Cancel</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={onClose} className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-bold uppercase text-xs tracking-widest px-6 py-3 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all">Cancel</button>
                            <button type="button" onClick={handleSubmit} disabled={isSaving} className="bg-gov-orange text-white font-bold uppercase text-xs tracking-widest py-3 px-8 rounded-xl hover:opacity-90 transition-all shadow-lg shadow-gov-orange/20 min-w-[160px]">
                                {isSaving ? <Spinner /> : isEditMode ? 'Update Ledger' : 'Create Ledger'}
                            </button>
                        </div>
                    </div>
                }
            >
                <div ref={containerRef} className="max-w-[1600px] mx-auto h-full flex flex-col gap-6 py-2 px-4">
                    
                    {/* Supervisor Selector Tabs */}
                    <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2">
                        <div className="flex items-center gap-2">
                            {sessions.map((session, idx) => {
                                const supervisor = state.supervisors.find(s => s.id === session.supervisorId);
                                return (
                                    <div key={idx} className="flex items-center">
                                        <button 
                                            onClick={() => setActiveSessionIndex(idx)}
                                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${activeSessionIndex === idx ? 'bg-gov-orange text-white shadow-lg shadow-gov-orange/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                                        >
                                            <span className="opacity-50">#{idx + 1}</span>
                                            {supervisor ? supervisor.name : 'Select Supervisor'}
                                        </button>
                                        {sessions.length > 1 && (
                                            <button 
                                                onClick={() => handleRemoveSession(idx)}
                                                className="ml-1 p-1 text-gray-400 hover:text-red-500 transition-colors"
                                                title="Remove this supervisor"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                            {sessions.length < 2 && (
                                <button 
                                    onClick={handleAddSecondSupervisor}
                                    className="px-4 py-2 rounded-xl text-xs font-bold bg-gov-orange/10 text-gov-orange border border-gov-orange/20 hover:bg-gov-orange/20 transition-all flex items-center gap-2"
                                >
                                    ➕ Add Second Supervisor
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Date</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)} className={`${inputClasses} !py-1 !px-3`} required/>
                            </div>
                        </div>
                    </div>

                    {/* Header Stats Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">Opening Balance</span>
                            <div className="flex items-center justify-between">
                                <span className="text-lg font-mono font-bold text-gray-900 dark:text-white">{formatCurrency(parseFloat(activeSession.openingBalance) || 0)}</span>
                                {activeSession.carryoverTooltip && (
                                    <div className="relative group cursor-help">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                        <div className="absolute bottom-full right-0 mb-2 w-64 hidden group-hover:block bg-gray-800 text-white text-[10px] p-3 rounded-xl shadow-2xl z-20 leading-relaxed">{activeSession.carryoverTooltip}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">Total Credit</span>
                            <span className="text-lg font-mono font-bold text-green-600 dark:text-green-400">{formatCurrency(totalCredit)}</span>
                        </div>
                        <div className="bg-red-50/30 dark:bg-red-900/10 p-3 rounded-2xl border border-red-100 dark:border-red-900/20">
                            <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest block mb-0.5">Total Expenses</span>
                            <span className="text-lg font-mono font-bold text-red-600 dark:text-red-400">{formatCurrency(expensesTotal)}</span>
                        </div>
                        <div className="bg-gov-orange/5 p-3 rounded-2xl border border-gov-orange/10">
                            <span className="text-[10px] font-bold text-gov-orange uppercase tracking-widest block mb-0.5">Closing Balance</span>
                            <span className={`text-lg font-mono font-bold ${closingBalance >= 0 ? 'text-gov-orange' : 'text-red-600'}`}>
                                {formatCurrency(closingBalance)}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                        
                        {/* Left Side: Configuration */}
                        <div className="lg:col-span-3 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                            <div className="space-y-3">
                                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-gray-800 pb-1.5">Supervisor Information</h3>
                                <div className="grid grid-cols-1 gap-3">
                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[10px] font-bold text-gray-500 uppercase">Supervisor</label>
                                            {setActivePage && <button type="button" onClick={() => { setActivePage('Supervisors'); onClose(); }} className="text-[10px] text-gov-orange font-bold hover:underline uppercase">Manage</button>}
                                        </div>
                                        <select value={activeSession.supervisorId} onChange={e => updateActiveSession({ supervisorId: e.target.value })} className={inputClasses}>
                                            <option value="">-- Select Supervisor --</option>
                                            {state.supervisors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-gray-800 pb-1.5">Financials</h3>
                                <div className="grid grid-cols-1 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Opening Balance (₹)</label>
                                        <input type="number" value={activeSession.openingBalance} onChange={e => updateActiveSession({ openingBalance: e.target.value })} className={inputClasses} placeholder="0.00" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Credit Received (₹)</label>
                                        <input type="number" value={activeSession.credit} onChange={e => updateActiveSession({ credit: e.target.value })} className={inputClasses} placeholder="0.00" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Credit Source</label>
                                        <input type="text" value={activeSession.creditSource} onChange={e => updateActiveSession({ creditSource: e.target.value })} className={inputClasses} placeholder="Source Name" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Notes</label>
                                <textarea value={activeSession.notes} onChange={e => updateActiveSession({ notes: e.target.value })} rows={2} className={`${inputClasses} resize-none`} placeholder="Additional details..." />
                            </div>
                        </div>

                        {/* Right Side: Expenses */}
                        <div className="lg:col-span-9 flex flex-col h-full gap-4">
                            <div className="flex flex-col gap-3">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Add Expense Item for {state.supervisors.find(s => s.id === activeSession.supervisorId)?.name || 'Supervisor'}</h3>
                                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase">
                                        <span className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">Ctrl + Enter</span>
                                        <span>to Add</span>
                                    </div>
                                </div>

                                <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-2xl border border-gray-100 dark:border-gray-800">
                                    <div className="grid grid-cols-12 gap-3">
                                        <div className="col-span-8">
                                            <input ref={expenseTitleRef} type="text" value={newExpTitle} onChange={e => setNewExpTitle(e.target.value)} placeholder="Particular / Description" className={inputClasses} />
                                        </div>
                                        <div className="col-span-4">
                                             <input type="number" value={newExpAmount} onChange={e => setNewExpAmount(e.target.value)} placeholder="Amount (₹)" className={inputClasses} />
                                        </div>
                                    </div>
                                    <button type="button" onClick={handleAddExpense} className="w-full mt-2 bg-gov-orange text-white font-bold uppercase text-[10px] tracking-widest py-2 rounded-xl hover:opacity-90 transition-all shadow-sm">+ Add Expense Item</button>
                                </div>
                            </div>
                            
                            <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
                                <div className="p-3 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
                                    <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Expense List ({activeSession.expenses.length})</h3>
                                    <span className="text-[10px] font-bold text-gray-500 uppercase">Total: {formatCurrency(expensesTotal)}</span>
                                </div>
                                <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                                    {activeSession.expenses.map((exp, index) => (
                                        <div 
                                            key={exp.tempId} 
                                            data-list-index={index}
                                            tabIndex={0}
                                            className="p-3 bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-700 rounded-xl shadow-sm hover:shadow-md transition-all group focus:ring-2 focus:ring-gov-orange/50 focus:outline-none flex items-center justify-between"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-6 h-6 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center text-[10px] font-bold text-gray-400">
                                                    {index + 1}
                                                </div>
                                                <p className="font-bold text-sm text-gray-900 dark:text-white">{exp.title}</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-bold font-mono text-sm text-gray-900 dark:text-white">{formatCurrency(exp.amount)}</span>
                                                <button onClick={(e) => { e.stopPropagation(); handleRemoveExpense(exp as TempExpense); }} tabIndex={-1} className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg">
                                                    <TrashIcon />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {activeSession.expenses.length === 0 && (
                                        <div className="h-full flex flex-col items-center justify-center py-12 text-center">
                                            <div className="w-12 h-12 bg-gray-50 dark:bg-gray-900 rounded-full flex items-center justify-center mb-3">
                                                <DailyIcon />
                                            </div>
                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">No expenses recorded for this date</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
        </>
    );
};
