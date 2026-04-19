
import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { AppStateHook, Expense, ExpenseCategory } from '../types';
import { EXPENSE_CATEGORIES } from '../constants';
import { toast } from '../utils/toast';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { formatCurrency, toYYYYMMDD, getTodayDateString } from '../utils/formatters';
import { ConfirmationModal } from './ConfirmationModal';
import { InfoCard } from './InfoCard';
import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts';
import { calculateMaterialLedgersAtDate } from '../utils/calculations';
import { ManageExpenseCategoriesModal } from './ManageExpenseCategoriesModal';

interface ExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    date: string; // YYYY-MM-DD
    expense?: Expense | null;
    keepOpenOnAdd?: boolean;
    showDateField?: boolean;
}

const categoryColors: Record<string, string> = {
    'Snacks': 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-300',
    'Current Bill': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
    'Lorry Rent': 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
    'Worker’s Transport Fare': 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
    'Brick Damage': 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300',
    'Others': 'bg-slate-200 text-slate-800 dark:bg-slate-700/50 dark:text-slate-300',
};

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="p-2 bg-[#111827] rounded-md border border-none shadow-lg text-xs">
                <p className="label font-bold text-white">{`${label} : ${formatCurrency(payload[0].value)}`}</p>
            </div>
        );
    }
    return null;
};

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;

export const ExpenseModal: React.FC<ExpenseModalProps> = ({ isOpen, onClose, appState, date, expense, keepOpenOnAdd = false, showDateField = false }) => {
    const { state, addExpense, updateExpense, deleteExpenses } = appState;
    
    // Guard against null state
    if (!state) {
        return null;
    }

    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState<string>('Others');
    const [customCategory, setCustomCategory] = useState('');
    const [notes, setNotes] = useState('');
    const [damagedBricks, setDamagedBricks] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [formDate, setFormDate] = useState('');
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

    const isEditMode = !!editingId;

    // Filter categories to remove salary-related options
    const { availableDefaultCategories, customCategories } = useMemo(() => {
        const availableDefaults = EXPENSE_CATEGORIES
            .filter(c => !state.deletedDefaultCategories.includes(c))
            .filter(c => c !== 'Workers Salary' && c !== 'Lorry Drivers Salary');
        const custom = state.customExpenseCategories;
        return { availableDefaultCategories: availableDefaults, customCategories: custom };
    }, [state.deletedDefaultCategories, state.customExpenseCategories]);


    const dailyExpenses = useMemo(() =>
        state.expenses
            .filter(e => e.date === formDate) 
            .sort((a, b) => a.title.localeCompare(b.title)),
        [state.expenses, formDate]
    );

    const monthlyCategoryTotal = useMemo(() => {
        if (!formDate) return 0;
        const viewDate = new Date(formDate + 'T12:00:00');
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);

        const categoryToFilter = category === 'Others' ? customCategory.trim() : category;

        return state.expenses
            .filter(e => {
                const expenseDate = new Date(e.date + 'T12:00:00');
                return e.category === categoryToFilter && expenseDate >= monthStart && expenseDate <= monthEnd;
            })
            .reduce((sum, e) => sum + e.amount, 0);
    }, [state.expenses, formDate, category, customCategory]);

    const trendData = useMemo(() => {
        if (!formDate) return [];
        const data = [];
        const today = new Date(formDate + 'T12:00:00');
        for (let i = 14; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dateStr = toYYYYMMDD(d);
            
            const total = state.expenses
                .filter(e => e.date === dateStr)
                .reduce((sum, e) => sum + e.amount, 0);
            
            data.push({
                name: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
                amount: total,
            });
        }
        return data;
    }, [state.expenses, formDate]);

    const resetForm = () => {
        setTitle('');
        setAmount('');
        setNotes('');
        setDamagedBricks('');
        setEditingId(null);
        setCategory(availableDefaultCategories[0] || 'Others');
        setCustomCategory('');
    };

    useEffect(() => {
        if (isOpen) {
            if (expense) {
                const isPredefined = [...EXPENSE_CATEGORIES, ...state.customExpenseCategories].includes(expense.category);
                if (isPredefined) {
                    setCategory(expense.category);
                    setCustomCategory('');
                } else {
                    setCategory('Others');
                    setCustomCategory(expense.category);
                }
                setTitle(expense.title);
                setAmount(String(expense.amount));
                setNotes(expense.notes || '');
                setDamagedBricks(expense.damagedBricks ? String(expense.damagedBricks) : '');
                setEditingId(expense.id);
                setFormDate(expense.date);
            } else {
                resetForm();
                setFormDate(date); 
            }
        }
    }, [expense, isOpen, date, state.customExpenseCategories, availableDefaultCategories]);
    
    useEffect(() => {
        if (category === 'Brick Damage' && damagedBricks && formDate) {
            const bricks = parseInt(damagedBricks);
            if (isNaN(bricks) || bricks <= 0) {
                setAmount('');
                return;
            }

            const ledgersAtDate = calculateMaterialLedgersAtDate(
                state.openingStock,
                state.purchases,
                state.productionRuns,
                state.materials,
                formDate
            );

            const costPerBrick = state.materials.reduce((sum, material) => {
                const cost = ledgersAtDate[material]?.avgCost || 0;
                const quantity = state.recipe[material] || 0;
                return sum + (cost * quantity);
            }, 0);
            
            if (costPerBrick > 0) {
                const totalLoss = bricks * costPerBrick;
                setAmount(totalLoss.toFixed(2));
            } else {
                toast('Could not calculate brick cost. Please enter amount manually.', 'warning');
            }
        }
    }, [category, damagedBricks, formDate, state.openingStock, state.purchases, state.productionRuns, state.recipe, state.materials]);


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const parsedAmount = parseFloat(amount) || 0;
        const finalTitle = title.trim() || "Untitled Expense";
        const finalDate = formDate || getTodayDateString();
        const finalCategory = (category === 'Others' ? customCategory.trim() : category) || 'Others';
        const bricks = category === 'Brick Damage' ? (parseInt(damagedBricks) || 0) : undefined;
        
        setIsSaving(true);
        setTimeout(() => {
            const expenseData: Omit<Expense, 'id'> = {
                date: finalDate,
                title: finalTitle,
                category: finalCategory,
                amount: parsedAmount,
                notes: notes.trim() || undefined,
                damagedBricks: bricks && bricks > 0 ? bricks : undefined,
            };

            if (isEditMode && editingId) {
                updateExpense({ ...expenseData, id: editingId });
                toast('Expense updated successfully!', 'success');
            } else {
                 if (category === 'Brick Damage' && damagedBricks) {
                    const autoNote = `${damagedBricks} Bricks damaged (auto-calculated)`;
                    expenseData.notes = notes.trim() ? `${notes.trim()}\n${autoNote}` : autoNote;
                }
                addExpense(expenseData);
                toast('Expense added!', 'success');
            }

            setIsSaving(false);
            if (keepOpenOnAdd && !isEditMode) {
                resetForm();
            } else {
                onClose();
            }
        }, 300);
    };
    
    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteExpenses([confirmDeleteId]);
            setConfirmDeleteId(null);
            toast('Expense deleted', 'success');
            if (confirmDeleteId === editingId) {
                 resetForm(); 
            }
        }
    };

    const handleEdit = (expToEdit: Expense) => {
        const isKnown = [...EXPENSE_CATEGORIES, ...state.customExpenseCategories].includes(expToEdit.category);
        if (isKnown) {
            setCategory(expToEdit.category);
            setCustomCategory('');
        } else {
            setCategory('Others');
            setCustomCategory(expToEdit.category);
        }
        setTitle(expToEdit.title);
        setAmount(String(expToEdit.amount));
        setNotes(expToEdit.notes || '');
        setDamagedBricks(expToEdit.damagedBricks ? String(expToEdit.damagedBricks) : '');
        setEditingId(expToEdit.id);
        setFormDate(expToEdit.date);
    };

    const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === '__MANAGE__') {
            setIsCategoryModalOpen(true);
        } else {
            setCategory(value);
        }
    };

    const inputClasses = "w-full px-4 py-2.5 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 transition-all font-medium text-sm text-text-primary dark:text-dark-text-primary placeholder:text-text-muted/50";
    const primaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-primary hover:bg-primary-hover text-white font-bold uppercase tracking-widest py-3 px-8 rounded-xl transition-all shadow-lg active:scale-95 min-w-[140px] text-xs";

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title={isEditMode ? 'Edit Expense' : 'Add Expense'}
                size="4xl"
                footer={
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                        <button type="button" onClick={isEditMode ? resetForm : onClose} className="bg-white dark:bg-dark-border border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-bold uppercase tracking-widest text-[10px] px-8 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-dark-border/80 transition-all shadow-sm active:scale-95">
                            {isEditMode ? 'Cancel Edit' : 'Close'}
                        </button>
                        <button type="submit" form="expense-form" disabled={isSaving} className={primaryButtonClasses}>
                            {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Expense'}
                        </button>
                    </div>
                }
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-6">
                         <form id="expense-form" onSubmit={handleSubmit} className="space-y-5">
                            {showDateField && (
                                <div>
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Date</label>
                                    <input
                                        type="date"
                                        value={formDate}
                                        onChange={(e) => setFormDate(e.target.value)}
                                        className={inputClasses}
                                    />
                                </div>
                            )}
                            <div>
                                <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Title</label>
                                <input type="text" value={title} onChange={e => setTitle(e.target.value)} className={inputClasses} placeholder="e.g., Office Supplies" />
                            </div>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                     <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Category</label>
                                    <select value={category} onChange={handleCategoryChange} className={inputClasses}>
                                        <optgroup label="Default Categories">
                                            {availableDefaultCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                        </optgroup>
                                        {customCategories.length > 0 && (
                                            <optgroup label="Custom Categories">
                                                {customCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                            </optgroup>
                                        )}
                                         <option disabled>──────────</option>
                                        <option value="__MANAGE__">➕ Manage Categories…</option>
                                    </select>
                                </div>
                               {category === 'Others' ? (
                                    <motion.div initial={{opacity: 0}} animate={{opacity: 1}} className="animate-fade-in-up">
                                        <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Custom Category</label>
                                        <input 
                                            type="text" 
                                            value={customCategory} 
                                            onChange={e => setCustomCategory(e.target.value)} 
                                            placeholder="e.g., Stationery"
                                            className={inputClasses} 
                                        />
                                    </motion.div>
                               ) : category === 'Brick Damage' ? (
                                    <motion.div initial={{opacity: 0}} animate={{opacity: 1}} className="animate-fade-in-up">
                                         <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Damaged Bricks</label>
                                        <input 
                                            type="number" 
                                            value={damagedBricks} 
                                            onChange={e => setDamagedBricks(e.target.value)} 
                                            placeholder="e.g., 200"
                                            className={inputClasses} 
                                        />
                                    </motion.div>
                               ) : <div></div>}
                            </div>
                            
                            <div>
                                 <div className="relative">
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Amount</label>
                                    <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className={`${inputClasses} font-mono font-bold text-base`} placeholder="0.00" />
                                     {category === 'Brick Damage' && (
                                        <div className="absolute top-7 right-0 h-full flex items-center pr-3 group cursor-help">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-text-muted/50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                            <div className="absolute bottom-full right-0 mb-2 w-max max-w-xs hidden group-hover:block bg-white dark:bg-dark-card text-text-primary dark:text-dark-text-primary text-[10px] p-3 rounded-xl shadow-xl z-20 border border-border dark:border-dark-border font-bold uppercase tracking-widest leading-relaxed">
                                                Calculated dynamically from material costs. You can override this value.
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Notes (Optional)</label>
                                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} placeholder="Add any additional details..." />
                            </div>
                        </form>
                        
                        <div className="pt-4 space-y-4">
                             <InfoCard title={`Total monthly expenses for '${category === 'Others' ? customCategory || '...' : category}'`}>
                                <p className="text-2xl font-bold font-mono text-primary dark:text-dark-primary tracking-tight">{formatCurrency(monthlyCategoryTotal)}</p>
                            </InfoCard>
                            <InfoCard title="Daily expense trend (last 15 days)">
                                 <div className="h-24 -mx-2 -mb-2">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={trendData}>
                                            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#F97316', strokeWidth: 1, strokeDasharray: '3 3' }} />
                                            <Area type="monotone" dataKey="amount" stroke="#F97316" fill="#F97316" fillOpacity={0.1} strokeWidth={2} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </InfoCard>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <h3 className="text-[10px] font-bold text-text-muted dark:text-dark-text-primary uppercase tracking-[0.2em] ml-1">Expenses for this day ({dailyExpenses.length})</h3>
                         <div className="max-h-[60vh] overflow-y-auto space-y-3 pr-2 -mr-2 no-scrollbar">
                            {dailyExpenses.length > 0 ? (
                                dailyExpenses.map(exp => (
                                    <div key={exp.id} className={`p-4 rounded-2xl flex justify-between items-center transition-all border ${editingId === exp.id ? 'bg-primary/5 border-primary ring-1 ring-primary/20' : 'bg-white dark:bg-dark-row-alt border-border dark:border-dark-border shadow-sm hover:border-primary/30'}`}>
                                        <div>
                                            <p className="font-bold text-text-primary dark:text-dark-text-primary text-sm mb-1">{exp.title}</p>
                                            <span className={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg ${categoryColors[exp.category] || categoryColors['Others']}`}>{exp.category}</span>
                                        </div>
                                        <div className="flex items-center gap-5">
                                            <p className="font-bold font-mono text-negative dark:text-dark-negative text-base">{formatCurrency(exp.amount)}</p>
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => handleEdit(exp)} className="p-2 rounded-xl text-text-muted hover:text-primary hover:bg-primary/10 dark:hover:bg-dark-primary/20 transition-all active:scale-90" aria-label="Edit">
                                                    <EditIcon />
                                                </button>
                                                <button onClick={() => handleDelete(exp.id)} className="p-2 rounded-xl text-text-muted hover:text-negative hover:bg-negative/10 dark:hover:bg-dark-negative/20 transition-all active:scale-90" aria-label="Delete">
                                                    <TrashIcon />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="py-20 text-center border-2 border-dashed border-border dark:border-dark-border rounded-2xl">
                                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest italic">No expenses recorded for this day.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </Modal>
            {isCategoryModalOpen && (
                <ManageExpenseCategoriesModal
                    isOpen={isCategoryModalOpen}
                    onClose={() => setIsCategoryModalOpen(false)}
                    appState={appState}
                />
            )}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this expense?</p>
                </ConfirmationModal>
            )}
        </>
    );
}

export default ExpenseModal;
