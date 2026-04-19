
import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook } from '../types';
import { ConfirmationModal } from '../../components/ConfirmationModal';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const CheckIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const XIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;

interface GenericManageModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    categories: string[];
    onAdd: (c: string) => void;
    onUpdate: (old: string, n: string) => void;
    onDelete: (c: string) => void;
}

const GenericManageCategoriesModal: React.FC<GenericManageModalProps> = ({ 
    isOpen, onClose, title, categories, onAdd, onUpdate, onDelete 
}) => {
    const [newCategory, setNewCategory] = useState('');
    const [editingCategory, setEditingCategory] = useState<{ old: string, current: string } | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

    const handleAdd = () => {
        if (newCategory.trim()) {
            onAdd(newCategory.trim());
            setNewCategory('');
        }
    };

    const handleUpdate = () => {
        if (editingCategory && editingCategory.current.trim() && editingCategory.current.trim() !== editingCategory.old.trim()) {
            onUpdate(editingCategory.old, editingCategory.current.trim());
        }
        setEditingCategory(null);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
            <Modal 
                isOpen={isOpen} 
                onClose={onClose} 
                title={title} 
                size="lg" 
                footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="space-y-4">
                    <div className="max-h-60 overflow-y-auto space-y-2 border dark:border-gray-700 rounded-lg p-2">
                        {categories.map(cat => (
                            <div key={cat} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50">
                                {editingCategory?.old === cat ? (
                                    <input 
                                        value={editingCategory.current} 
                                        onChange={e => setEditingCategory({ ...editingCategory, current: e.target.value })} 
                                        className={inputClasses}
                                        autoFocus
                                        onKeyDown={e => {if (e.key === 'Enter') { e.preventDefault(); handleUpdate(); }}}
                                    />
                                ) : (
                                    <span className="text-sm">{cat}</span>
                                )}
                                <div className="flex items-center gap-1 ml-4">
                                    {editingCategory?.old === cat ? (
                                        <>
                                            <button onClick={handleUpdate} className="p-1.5 rounded-full text-green-500 hover:bg-green-500/10"><CheckIcon /></button>
                                            <button onClick={() => setEditingCategory(null)} className="p-1.5 rounded-full text-red-500 hover:bg-red-500/10"><XIcon /></button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => setEditingCategory({ old: cat, current: cat })} className="p-1.5 rounded-full hover:bg-gov-orange/10"><EditIcon /></button>
                                            <button onClick={() => setConfirmDelete(cat)} className="p-1.5 text-red-500 rounded-full hover:bg-red-500/10"><TrashIcon /></button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); handleAdd(); }} className="flex gap-2">
                        <input 
                            value={newCategory} 
                            onChange={e => setNewCategory(e.target.value)} 
                            placeholder="New category name"
                            className={inputClasses}
                        />
                        <button type="submit" className="bg-gov-orange/20 text-gov-orange font-semibold py-2 px-3 rounded-lg hover:bg-gov-orange/30 transition-colors text-sm whitespace-nowrap">+ Add</button>
                    </form>
                </div>
            </Modal>
            {confirmDelete && (
                <ConfirmationModal 
                    isOpen={!!confirmDelete} 
                    onClose={() => setConfirmDelete(null)} 
                    onConfirm={() => { onDelete(confirmDelete); setConfirmDelete(null); }} 
                    title="Confirm Delete" 
                    variant="destructive" 
                    confirmText="Delete"
                >
                    <p>Are you sure you want to delete the category "<strong>{confirmDelete}</strong>"? This action might be blocked if it's currently in use.</p>
                </ConfirmationModal>
            )}
        </>
    );
};

interface ManageOtherExpenseCategoriesModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

export const ManageOtherExpenseCategoriesModal: React.FC<ManageOtherExpenseCategoriesModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addOtherExpenseCategory, updateOtherExpenseCategory, deleteOtherExpenseCategory } = appState;
    
    return <GenericManageCategoriesModal 
        isOpen={isOpen} onClose={onClose} title="Manage Expense Categories"
        categories={state.other_expense_categories}
        onAdd={addOtherExpenseCategory}
        onUpdate={updateOtherExpenseCategory}
        onDelete={deleteOtherExpenseCategory}
    />
};

export const ManageLedgerExpenseCategoriesModal: React.FC<ManageOtherExpenseCategoriesModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addLedgerExpenseCategory, updateLedgerExpenseCategory, deleteLedgerExpenseCategory } = appState;
    
    return <GenericManageCategoriesModal 
        isOpen={isOpen} onClose={onClose} title="Manage Ledger Categories"
        categories={state.ledger_expense_categories}
        onAdd={addLedgerExpenseCategory}
        onUpdate={updateLedgerExpenseCategory}
        onDelete={deleteLedgerExpenseCategory}
    />
};