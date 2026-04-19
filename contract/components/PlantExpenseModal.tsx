
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, PlantExpense } from '../types';
import { formatCurrency, getYesterdayDateString } from '../utils/formatters';
import { useKeyboardEntry } from '../hooks/useKeyboardEntry';
import { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';

// Icons
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;

interface PlantExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    expenseToEdit?: PlantExpense | null;
}

type TempPlantExpense = {
    tempId: string;
    particulars: string;
    amount: number;
    details: string;
};

export const PlantExpenseModal: React.FC<PlantExpenseModalProps> = ({ isOpen, onClose, appState, project, expenseToEdit }) => {
    const { addPlantExpenses, updatePlantExpense } = appState;
    const isEditMode = !!expenseToEdit;
    const [date, setDate] = useState('');
    const [tempExpenses, setTempExpenses] = useState<TempPlantExpense[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const dateInputRef = useRef<HTMLInputElement>(null);
    const particularsInputRef = useRef<HTMLInputElement>(null);

    // Form Inputs
    const [particulars, setParticulars] = useState('');
    const [amount, setAmount] = useState('');
    const [details, setDetails] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (expenseToEdit) {
                setDate(expenseToEdit.date);
                setParticulars(expenseToEdit.particulars);
                setAmount(String(expenseToEdit.amount));
                setDetails(expenseToEdit.details || '');
                setTempExpenses([]);
            } else {
                setDate(getYesterdayDateString());
                setTempExpenses([]);
                resetForm();
            }
            setTimeout(() => dateInputRef.current?.focus(), 100);
        }
    }, [isOpen, expenseToEdit]);

    const resetForm = () => {
        setParticulars('');
        setAmount('');
        setDetails('');
    };

    const sessionTotal = useMemo(() => tempExpenses.reduce((sum, e) => sum + e.amount, 0), [tempExpenses]);

    const handleAddEntry = () => {
        if (!particulars.trim()) return;
        const cost = parseFloat(amount);
        if (!cost || cost <= 0) return;

        setTempExpenses(prev => [...prev, {
            tempId: `temp_${Date.now()}`,
            particulars: particulars.trim(),
            amount: cost,
            details: details.trim()
        }]);
        resetForm();
        if(particularsInputRef.current) particularsInputRef.current.focus();
    };

    const handleRemoveEntry = (item: TempPlantExpense) => {
        setTempExpenses(prev => prev.filter(e => e.tempId !== item.tempId));
    };
    
    const handleEditEntry = (item: TempPlantExpense) => {
        handleRemoveEntry(item);
        setParticulars(item.particulars);
        setAmount(String(item.amount));
        setDetails(item.details);
        if(particularsInputRef.current) particularsInputRef.current.focus();
    };
    
    const handleDuplicateEntry = (item: TempPlantExpense) => {
        setParticulars(item.particulars);
        setAmount(String(item.amount));
        setDetails(item.details);
        if(particularsInputRef.current) particularsInputRef.current.focus();
    };

    const handleSaveAll = () => {
        if (isEditMode && expenseToEdit) {
            if (!particulars.trim() || !amount) return;
            setIsSaving(true);
            setTimeout(() => {
                updatePlantExpense({
                    ...expenseToEdit,
                    date: date,
                    particulars: particulars.trim(),
                    amount: parseFloat(amount),
                    details: details.trim()
                });
                setIsSaving(false);
                onClose();
            }, 500);
            return;
        }

        if (tempExpenses.length === 0) return;
        setIsSaving(true);

        const expensesToSave = tempExpenses.map(e => ({
            project_id: project.id,
            date: date,
            particulars: e.particulars,
            amount: e.amount,
            details: e.details
        }));

        setTimeout(() => {
            addPlantExpenses(expensesToSave);
            setIsSaving(false);
            onClose();
        }, 500);
    };
    
    useKeyboardEntry(containerRef, {
        onAdd: handleAddEntry,
        onSubmit: handleSaveAll,
        onClose,
        onDelete: handleRemoveEntry,
        onEdit: handleEditEntry,
        onDuplicate: handleDuplicateEntry,
        listItems: tempExpenses
    });

    const inputClasses = "w-full bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gov-orange/50 focus:bg-gov-orange/5 transition-all";
    const labelClasses = "block text-xs font-bold text-gov-grey dark:text-gray-400 mb-1.5 uppercase tracking-wide";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Plant Expense Entry" size="5xl" footer={<></>}>
            <div ref={containerRef} className="flex flex-col h-[70vh] max-h-[700px] relative pt-6">
                <KeyboardShortcutsHelp className="absolute top-0 right-0 z-10" />
                
                {/* Header Area */}
                <div className="px-6 pt-2 pb-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
                        <div className="col-span-12 md:col-span-3">
                            <label className={labelClasses}>Date</label>
                            <input 
                                type="date" 
                                ref={dateInputRef}
                                value={date} 
                                onChange={e => setDate(e.target.value)} 
                                className={inputClasses} 
                            />
                        </div>
                        
                        <div className="col-span-12 md:col-span-9">
                            <div className="grid grid-cols-1 md:grid-cols-10 gap-4">
                                <div className="md:col-span-4">
                                    <label className={labelClasses}>Particulars</label>
                                    <input 
                                        type="text" 
                                        ref={particularsInputRef}
                                        value={particulars} 
                                        onChange={e => setParticulars(e.target.value)} 
                                        placeholder="e.g. Repair, Fuel" 
                                        className={inputClasses}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClasses}>Amount (₹)</label>
                                    <input 
                                        type="number" 
                                        value={amount} 
                                        onChange={e => setAmount(e.target.value)} 
                                        placeholder="0.00" 
                                        className={inputClasses}
                                    />
                                </div>
                                <div className="md:col-span-4">
                                    <label className={labelClasses}>Notes <span className="text-gray-400 font-normal normal-case">(optional)</span></label>
                                    <input 
                                        type="text" 
                                        value={details} 
                                        onChange={e => setDetails(e.target.value)} 
                                        placeholder="Details" 
                                        className={inputClasses}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end items-center pt-2 border-t border-gray-200 dark:border-gray-700/50 mt-4">
                        <div className="mr-4 text-sm text-gov-grey dark:text-gray-400">
                            Entry Total: <span className="font-bold text-gov-black dark:text-white font-mono">{formatCurrency(parseFloat(amount) || 0)}</span>
                        </div>
                        {!isEditMode && (
                            <button 
                                onClick={handleAddEntry} 
                                disabled={!particulars || !amount}
                                className="bg-gov-black dark:bg-white text-white dark:text-black font-bold py-2 px-6 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-sm"
                            >
                                <PlusIcon className="w-4 h-4" /> Add Expense <span className="text-xs font-normal opacity-70 ml-1">(Ctrl+Enter)</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* List Area */}
                {!isEditMode && (
                    <div className="flex-1 overflow-hidden flex flex-col bg-white dark:bg-dark-card">
                        <div className="px-6 py-3 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-xs font-bold text-gov-grey uppercase tracking-wider">Expenses Added ({tempExpenses.length})</h3>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-0">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs text-gov-grey uppercase sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 font-semibold border-b dark:border-gray-700">Particulars</th>
                                        <th className="px-6 py-3 font-semibold border-b dark:border-gray-700">Amount (₹)</th>
                                        <th className="px-6 py-3 font-semibold border-b dark:border-gray-700">Notes</th>
                                        <th className="px-6 py-3 font-semibold border-b dark:border-gray-700 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {tempExpenses.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-12 text-center text-gov-grey dark:text-gray-500">
                                                No expenses added yet. Start adding above.
                                            </td>
                                        </tr>
                                    ) : (
                                        tempExpenses.map((item, idx) => (
                                            <tr 
                                                key={item.tempId} 
                                                data-list-index={idx}
                                                tabIndex={0}
                                                className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 focus:bg-gov-orange/10 focus:outline-none transition-colors cursor-pointer"
                                            >
                                                <td className="px-6 py-3 font-medium text-gov-black dark:text-white">{item.particulars}</td>
                                                <td className="px-6 py-3 font-mono">{formatCurrency(item.amount)}</td>
                                                <td className="px-6 py-3 text-gov-grey truncate max-w-xs">{item.details || '-'}</td>
                                                <td className="px-6 py-3 text-right">
                                                    <button onClick={(e) => { e.stopPropagation(); handleRemoveEntry(item); }} tabIndex={-1} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                                                        <TrashIcon />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Footer */}
                <div className="p-4 bg-white dark:bg-dark-card border-t border-gray-200 dark:border-gray-800 flex items-center justify-end gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] rounded-b-2xl mt-auto">
                    {!isEditMode && (
                        <>
                            <div>
                                <p className="text-xs text-gov-grey uppercase font-bold mr-4">Total for {date}</p>
                            </div>
                            <div className="mr-6">
                                <p className="text-2xl font-mono font-bold text-gov-orange">{formatCurrency(sessionTotal)}</p>
                            </div>
                        </>
                    )}
                    <div className="flex gap-3">
                        <button onClick={onClose} className="px-6 py-2.5 font-semibold text-gov-grey dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
                            Cancel
                        </button>
                        <button 
                            onClick={handleSaveAll} 
                            disabled={isSaving || (!isEditMode && tempExpenses.length === 0) || (isEditMode && (!particulars || !amount))}
                            className="px-8 py-2.5 bg-gov-orange text-white font-bold rounded-lg shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {isSaving ? <Spinner className="w-4 h-4 text-white" /> : (isEditMode ? 'Update Expense' : 'Save Expenses')}
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};
