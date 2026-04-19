
import React, { useState } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook } from '../types';
import { EXPENSE_CATEGORIES } from '../constants';
import { ConfirmationModal } from './ConfirmationModal';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const CheckIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const XIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;

interface ManageExpenseCategoriesModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
}

export const ManageExpenseCategoriesModal: React.FC<ManageExpenseCategoriesModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addCustomExpenseCategory, updateCustomExpenseCategory, deleteExpenseCategory } = appState;
    const [newCategory, setNewCategory] = useState('');
    const [editingCategory, setEditingCategory] = useState<{ old: string, current: string } | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

    const handleAdd = () => {
        if (newCategory.trim()) {
            addCustomExpenseCategory(newCategory.trim());
            setNewCategory('');
        }
    };

    const handleUpdate = () => {
        if (editingCategory && editingCategory.current.trim() && editingCategory.current.trim() !== editingCategory.old.trim()) {
            updateCustomExpenseCategory(editingCategory.old, editingCategory.current.trim());
        }
        setEditingCategory(null);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50";

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title="Manage Expense Categories"
                size="lg"
                footer={<button onClick={onClose} className="bg-primary text-white font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="space-y-4">
                    <div className="max-h-60 overflow-y-auto space-y-2 border dark:border-dark-border rounded-lg p-2">
                        {/* Default Categories */}
                        {EXPENSE_CATEGORIES.filter(cat => !state.deletedDefaultCategories.includes(cat)).map(cat => (
                            <div key={cat} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-dark-border/20">
                                <span className="text-sm font-medium">{cat} <span className="text-xs text-text-secondary">(default)</span></span>
                                {cat !== 'Others' && (
                                    <div className="flex items-center gap-1 ml-4">
                                        <button onClick={() => setConfirmDelete(cat)} className="p-1.5 rounded-full text-text-secondary hover:text-negative hover:bg-negative/10 transition-colors"><TrashIcon /></button>
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Custom Categories */}
                        {state.customExpenseCategories.map(cat => (
                            <div key={cat} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-dark-border/20">
                                {editingCategory?.old === cat ? (
                                    <input 
                                        value={editingCategory.current}
                                        onChange={e => setEditingCategory({ ...editingCategory, current: e.target.value })}
                                        className={inputClasses}
                                        autoFocus
                                        onKeyDown={e => {if (e.key === 'Enter') { e.preventDefault(); handleUpdate(); }}}
                                    />
                                ) : (
                                    <span className="text-sm font-medium">{cat}</span>
                                )}
                                <div className="flex items-center gap-1 ml-4">
                                    {editingCategory?.old === cat ? (
                                        <>
                                            <button onClick={handleUpdate} className="p-1.5 rounded-full text-positive hover:bg-positive/10"><CheckIcon /></button>
                                            <button onClick={() => setEditingCategory(null)} className="p-1.5 rounded-full text-negative hover:bg-negative/10"><XIcon /></button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => setEditingCategory({ old: cat, current: cat })} className="p-1.5 rounded-full text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors"><EditIcon /></button>
                                            <button onClick={() => setConfirmDelete(cat)} className="p-1.5 rounded-full text-text-secondary hover:text-negative hover:bg-negative/10 transition-colors"><TrashIcon /></button>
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
                        <button type="submit" className="bg-primary/20 text-primary font-semibold py-2 px-3 rounded-lg hover:bg-primary/30 transition-colors text-sm whitespace-nowrap">+ Add</button>
                    </form>
                </div>
            </Modal>
            {confirmDelete && (
                <ConfirmationModal
                    isOpen={!!confirmDelete}
                    onClose={() => setConfirmDelete(null)}
                    onConfirm={() => { deleteExpenseCategory(confirmDelete); setConfirmDelete(null); }}
                    title="Confirm Delete"
                    variant="destructive"
                    confirmText="Delete"
                >
                    <p>Are you sure you want to delete the category "<strong>{confirmDelete}</strong>"?</p>
                    <p className="mt-2 text-sm text-text-secondary">Any existing expenses with this category will be moved to "Others".</p>
                </ConfirmationModal>
            )}
        </>
    );
};
