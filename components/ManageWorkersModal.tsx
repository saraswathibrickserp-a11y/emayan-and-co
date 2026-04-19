import React, { useState, useMemo } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, Worker } from '../types';
import { ConfirmationModal } from './ConfirmationModal';
import { Checkbox } from './Checkbox';
import { BulkActionsToolbar } from './BulkActionsToolbar';
import { WorkerMasterModal } from './WorkerMasterModal';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ManageWorkersModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
}

export const ManageWorkersModal: React.FC<ManageWorkersModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, deleteWorkers } = appState;
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
    const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isConfirmBulkDeleteOpen, setIsConfirmBulkDeleteOpen] = useState(false);

    const filteredWorkers = useMemo(() => {
        const searchLower = searchTerm.toLowerCase();
        return state.workers.filter(w => {
            const name = w.name || '';
            const designation = w.designation || '';
            const mobile = w.mobile || '';
            return name.toLowerCase().includes(searchLower) || 
                   designation.toLowerCase().includes(searchLower) ||
                   mobile.includes(searchTerm);
        }).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }, [state.workers, searchTerm]);

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredWorkers.map(w => w.id));
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleAddNew = () => {
        setEditingWorker(null);
        setIsWorkerModalOpen(true);
    };

    const handleEdit = (worker: Worker) => {
        setEditingWorker(worker);
        setIsWorkerModalOpen(true);
    };

    const executeBulkDelete = () => {
        deleteWorkers(selectedIds);
        setSelectedIds([]);
        setIsConfirmBulkDeleteOpen(false);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50";

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredWorkers.length;
    const isAllSelected = filteredWorkers.length > 0 && selectedIds.length === filteredWorkers.length;

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title="Manage Labour (Workers Master)"
                size="5xl"
                footer={<button onClick={onClose} className="bg-primary text-white font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                        <input
                            type="search"
                            placeholder="Search by name, contact or designation..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className={`${inputClasses} max-w-sm`}
                        />
                        <button onClick={handleAddNew} className="bg-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors text-sm shadow-md whitespace-nowrap">
                            + Add New Worker
                        </button>
                    </div>

                    <div className="relative">
                        <BulkActionsToolbar
                            selectedCount={selectedIds.length}
                            totalCount={filteredWorkers.length}
                            onClearSelection={() => setSelectedIds([])}
                            onSelectAll={() => setSelectedIds(filteredWorkers.map(w => w.id))}
                            isAllSelected={selectedIds.length === filteredWorkers.length}
                        >
                            <button
                                onClick={() => setIsConfirmBulkDeleteOpen(true)}
                                className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"
                            >
                                <TrashIcon /> Delete Selected
                            </button>
                        </BulkActionsToolbar>

                        <div className="max-h-[50vh] overflow-y-auto border border-border dark:border-dark-border rounded-lg mt-2">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-row-alt dark:bg-dark-row-alt sticky top-0 z-10 text-xs uppercase text-text-secondary dark:text-dark-text-secondary">
                                    <tr>
                                        <th className="p-4 w-4">
                                            <Checkbox
                                                indeterminate={isIndeterminate}
                                                checked={isAllSelected}
                                                onChange={handleSelectAll}
                                            />
                                        </th>
                                        <th className="p-4 font-semibold">Worker ID</th>
                                        <th className="p-4 font-semibold">Name</th>
                                        <th className="p-4 font-semibold">Contact</th>
                                        <th className="p-4 font-semibold">Designation</th>
                                        <th className="p-4 text-center font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border dark:divide-dark-border">
                                    {filteredWorkers.map(worker => (
                                        <tr key={worker.id} className={`hover:bg-gray-50 dark:hover:bg-dark-border/20 ${selectedIds.includes(worker.id) ? 'bg-primary/5' : ''}`}>
                                            <td className="p-4">
                                                <Checkbox checked={selectedIds.includes(worker.id)} onChange={() => handleSelectOne(worker.id)} />
                                            </td>
                                            <td className="p-4 font-mono text-xs">{worker.workerId}</td>
                                            <td className="p-4 font-medium text-text-primary dark:text-dark-text-primary">{worker.name}</td>
                                            <td className="p-4 text-text-secondary dark:text-dark-text-secondary">
                                                {worker.mobile || '—'}
                                            </td>
                                            <td className="p-4 text-text-secondary dark:text-dark-text-secondary">{worker.designation || '—'}</td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center items-center gap-2">
                                                    <button onClick={() => handleEdit(worker)} className="p-1.5 rounded-full text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors" title="Edit Worker">
                                                        <EditIcon />
                                                    </button>
                                                    <button onClick={() => setConfirmDeleteId(worker.id)} className="p-1.5 rounded-full text-text-secondary hover:text-negative hover:bg-negative/10 transition-colors" title="Delete Worker">
                                                        <TrashIcon />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredWorkers.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="p-12 text-center text-text-secondary">No workers found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </Modal>

            {isWorkerModalOpen && (
                <WorkerMasterModal
                    isOpen={isWorkerModalOpen}
                    onClose={() => setIsWorkerModalOpen(false)}
                    appState={appState}
                    workerToEdit={editingWorker}
                />
            )}

            {isConfirmBulkDeleteOpen && (
                <ConfirmationModal
                    isOpen={isConfirmBulkDeleteOpen}
                    onClose={() => setIsConfirmBulkDeleteOpen(false)}
                    onConfirm={executeBulkDelete}
                    title="Confirm Deletion"
                    variant="destructive"
                    confirmText="Delete Workers"
                >
                    <p>Are you sure you want to delete {selectedIds.length} workers? This will remove them from the master list.</p>
                </ConfirmationModal>
            )}

            {confirmDeleteId && (
                <ConfirmationModal
                    isOpen={!!confirmDeleteId}
                    onClose={() => setConfirmDeleteId(null)}
                    onConfirm={() => { deleteWorkers([confirmDeleteId]); setConfirmDeleteId(null); }}
                    title="Delete Worker"
                    variant="destructive"
                    confirmText="Delete"
                >
                    <p>Are you sure you want to delete this worker from the master list?</p>
                </ConfirmationModal>
            )}
        </>
    );
};
