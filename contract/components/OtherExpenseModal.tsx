
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, OtherExpense } from '../types';
import { useKeyboardEntry } from '../hooks/useKeyboardEntry';
import { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';
import { formatCurrency, getYesterdayDateString } from '../utils/formatters';

// Icons
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;

interface OtherExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    expenseToEdit?: OtherExpense | null;
}

type TempOtherExpense = {
    tempId: string;
    category: string;
    particulars: string;
    amount: number;
    vendor_id?: string;
    notes?: string;
};

export const OtherExpenseModal: React.FC<OtherExpenseModalProps> = ({ isOpen, onClose, appState, project, expenseToEdit }) => {
    const isEditMode = !!expenseToEdit;
    const { state, addMultipleOtherExpenses, updateOtherExpense } = appState;

    const containerRef = useRef<HTMLDivElement>(null);
    const dateInputRef = useRef<HTMLInputElement>(null);
    const particularsInputRef = useRef<HTMLInputElement>(null);

    // Global State for the modal
    const [date, setDate] = useState('');
    const [tempExpenses, setTempExpenses] = useState<TempOtherExpense[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    // Form Inputs
    const [particulars, setParticulars] = useState('');
    const [amount, setAmount] = useState('');
    const [vendorId, setVendorId] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (expenseToEdit) {
                // Single Edit Mode Initialization
                setDate(expenseToEdit.date);
                setParticulars(expenseToEdit.particulars);
                setAmount(String(expenseToEdit.amount));
                setVendorId(expenseToEdit.vendor_id || '');
                setNotes(expenseToEdit.notes || '');
                setTempExpenses([]); 
            } else {
                // Multi-Add Mode Initialization
                setDate(getYesterdayDateString());
                resetForm();
                setTempExpenses([]);
            }
            // Focus logic
            setTimeout(() => {
                if (isEditMode) particularsInputRef.current?.focus();
                else dateInputRef.current?.focus();
            }, 100);
        }
    }, [expenseToEdit, isOpen]);

    const resetForm = () => {
        setParticulars('');
        setAmount('');
        setVendorId('');
        setNotes('');
    };

    const handleAddEntry = () => {
        if (!particulars.trim() || !amount) return;
        const cost = parseFloat(amount);
        if (isNaN(cost) || cost <= 0) return;

        const newEntry: TempOtherExpense = {
            tempId: `temp_${Date.now()}_${Math.random()}`,
            category: 'General',
            particulars: particulars.trim(),
            amount: cost,
            vendor_id: vendorId || undefined,
            notes: notes.trim()
        };

        setTempExpenses(prev => [...prev, newEntry]);
        resetForm();
        particularsInputRef.current?.focus();
    };

    const handleRemoveEntry = (item: TempOtherExpense) => {
        setTempExpenses(prev => prev.filter(e => e.tempId !== item.tempId));
    };

    const handleEditEntry = (item: TempOtherExpense) => {
        handleRemoveEntry(item);
        setParticulars(item.particulars);
        setAmount(String(item.amount));
        setVendorId(item.vendor_id || '');
        setNotes(item.notes || '');
        particularsInputRef.current?.focus();
    };
    
    const handleDuplicateEntry = (item: TempOtherExpense) => {
        setParticulars(item.particulars);
        setAmount(String(item.amount));
        setVendorId(item.vendor_id || '');
        setNotes(item.notes || '');
        particularsInputRef.current?.focus();
    };

    const handleSave = () => {
        setIsSaving(true);

        if (isEditMode && expenseToEdit) {
            // Single Update
            const updatedExpense = {
                ...expenseToEdit,
                date,
                category: 'General',
                particulars,
                amount: parseFloat(amount) || 0,
                vendor_id: vendorId || undefined,
                notes
            };
            setTimeout(() => {
                updateOtherExpense(updatedExpense);
                setIsSaving(false);
                onClose();
            }, 300);
        } else {
            // Multi-Add Submission
            if (tempExpenses.length === 0) {
                // If user filled form but didn't click add, try to add it now
                if (particulars && amount) {
                    const cost = parseFloat(amount);
                    if (cost > 0) {
                        const finalItem = {
                            project_id: project.id,
                            date,
                            category: 'General',
                            particulars,
                            amount: cost,
                            vendor_id: vendorId || undefined,
                            notes
                        };
                        setTimeout(() => {
                            addMultipleOtherExpenses([finalItem]);
                            setIsSaving(false);
                            onClose();
                        }, 300);
                        return;
                    }
                }
                setIsSaving(false);
                return;
            }

            const batch = tempExpenses.map(e => ({
                project_id: project.id,
                date,
                category: e.category,
                particulars: e.particulars,
                amount: e.amount,
                vendor_id: e.vendor_id,
                notes: e.notes
            }));

            setTimeout(() => {
                addMultipleOtherExpenses(batch);
                setIsSaving(false);
                onClose();
            }, 500);
        }
    };

    // Keyboard Handling
    useKeyboardEntry(containerRef, {
        onAdd: handleAddEntry,
        onSubmit: handleSave,
        onClose,
        onDelete: handleRemoveEntry,
        onEdit: handleEditEntry,
        onDuplicate: handleDuplicateEntry,
        listItems: tempExpenses
    });

    const sessionTotal = tempExpenses.reduce((sum, e) => sum + e.amount, 0);
    const inputClasses = "w-full bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gov-orange/50 focus:bg-gov-orange/5 transition-all";
    const labelClasses = "block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Expense' : 'Other Expenses Entry'}
            fullScreen
            footer={<></>}
        >
            <div ref={containerRef} className="flex flex-col h-full relative pt-2 max-w-[1200px] mx-auto">
                <KeyboardShortcutsHelp className="absolute top-0 right-0 z-10" />

                {/* --- TOP SECTION: ENTRY FORM --- */}
                <div className="px-4 pt-1 pb-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20 rounded-xl">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3">
                        {/* Date (Sticky per session) */}
                        <div className="col-span-12 md:col-span-3">
                            <label className={labelClasses}>Date</label>
                            <input 
                                type="date" 
                                ref={dateInputRef}
                                value={date} 
                                onChange={e => setDate(e.target.value)} 
                                className={inputClasses} 
                                required
                            />
                        </div>

                        {/* Form Fields */}
                        <div className="col-span-12 md:col-span-9">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                                {/* Row 1 */}
                                <div className="md:col-span-9">
                                    <label className={labelClasses}>Particulars</label>
                                    <input 
                                        type="text" 
                                        ref={particularsInputRef}
                                        value={particulars} 
                                        onChange={e => setParticulars(e.target.value)} 
                                        className={inputClasses} 
                                        placeholder="e.g. Tea & Snacks"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <label className={labelClasses}>Amount (₹)</label>
                                    <input 
                                        type="number" 
                                        value={amount} 
                                        onChange={e => setAmount(e.target.value)} 
                                        className={`${inputClasses} font-bold text-gov-orange`} 
                                        placeholder="0.00"
                                    />
                                </div>

                                {/* Row 2 */}
                                <div className="md:col-span-4">
                                    <label className={labelClasses}>Vendor (Optional)</label>
                                    <select value={vendorId} onChange={e => setVendorId(e.target.value)} className={inputClasses}>
                                        <option value="">-- None --</option>
                                        {state.vendors.map(v => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}
                                    </select>
                                </div>
                                <div className="md:col-span-8">
                                    <label className={labelClasses}>Notes (Optional)</label>
                                    <input 
                                        type="text" 
                                        value={notes} 
                                        onChange={e => setNotes(e.target.value)} 
                                        className={inputClasses} 
                                        placeholder="Additional details..."
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Add Button Row (Visible only in Add Mode) */}
                    {!isEditMode && (
                        <div className="flex justify-end items-center pt-2 border-t border-gray-200 dark:border-gray-700/50 mt-2">
                            <div className="mr-4 text-xs text-gov-grey dark:text-gray-400">
                                Entry Total: <span className="font-bold text-gov-black dark:text-white font-mono">{formatCurrency(parseFloat(amount) || 0)}</span>
                            </div>
                            <button 
                                onClick={handleAddEntry} 
                                disabled={!particulars || !amount}
                                className="bg-gov-black dark:bg-white text-white dark:text-black font-bold py-1.5 px-6 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-sm text-sm"
                            >
                                <PlusIcon className="w-4 h-4" /> Add Entry <span className="text-[10px] font-normal opacity-70 ml-1">(Ctrl+Enter)</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* --- LIST SECTION (Hidden in Edit Mode) --- */}
                {!isEditMode && (
                    <div className="flex-1 overflow-hidden flex flex-col bg-white dark:bg-dark-card mt-3 rounded-xl border border-gray-100 dark:border-gray-800">
                        <div className="px-4 py-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-[10px] font-bold text-gov-grey uppercase tracking-wider">Expenses Added ({tempExpenses.length})</h3>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-0">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="bg-gray-50 dark:bg-gray-800/50 text-[10px] text-gov-grey uppercase sticky top-0 z-10">
                                    <tr>
                                        <th className="px-4 py-2 font-bold border-b dark:border-gray-700">Particulars</th>
                                        <th className="px-4 py-2 font-bold border-b dark:border-gray-700">Amount (₹)</th>
                                        <th className="px-4 py-2 font-bold border-b dark:border-gray-700 w-1/4">Notes</th>
                                        <th className="px-4 py-2 font-bold border-b dark:border-gray-700 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {tempExpenses.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-8 text-center text-gov-grey dark:text-gray-500 text-xs">
                                                No expenses added yet. Fill the form above to add an expense.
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
                                                <td className="px-4 py-2 font-medium text-gov-black dark:text-white text-xs">{item.particulars}</td>
                                                <td className="px-4 py-2 font-mono text-xs font-bold">{formatCurrency(item.amount)}</td>
                                                <td className="px-4 py-2 text-gov-grey truncate max-w-xs text-xs">{item.notes || '-'}</td>
                                                <td className="px-4 py-2 text-right">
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

                {/* --- FOOTER --- */}
                <div className="p-4 bg-white dark:bg-dark-card border-t border-gray-200 dark:border-gray-800 flex items-center justify-end gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] rounded-b-2xl mt-auto">
                    {!isEditMode && (
                        <div className="mr-6">
                            <span className="text-[10px] text-gov-grey uppercase font-bold mr-2">Session Total:</span>
                            <span className="text-2xl font-mono font-bold text-gov-orange">{formatCurrency(sessionTotal)}</span>
                        </div>
                    )}
                    <button onClick={onClose} className="px-6 py-2 font-semibold text-gov-grey dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-sm">
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave} 
                        disabled={isSaving || (!isEditMode && tempExpenses.length === 0 && !particulars)}
                        className="px-8 py-2 bg-gov-orange text-white font-bold rounded-lg shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
                    >
                        {isSaving ? <Spinner className="w-4 h-4 text-white" /> : isEditMode ? 'Save Changes' : 'Save All Entries'}
                    </button>
                </div>
            </div>
        </Modal>
    );
};
