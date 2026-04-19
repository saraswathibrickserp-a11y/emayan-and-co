
import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../components/Card';
import { AppStateHook, Worker, WorkerGroup, WorkerStatus, SalaryMode } from '../types';
import { formatCurrency } from '../utils/formatters';
import { WorkerMasterModal } from '../components/WorkerMasterModal';
import { WorkerGroupModal } from '../components/WorkerGroupModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { toast } from '../utils/toast';
import { WorkerSalaryDetailsModal } from './WorkerSalaryDetailsModal';
import { Spinner } from '../components/Spinner';

export const Workers: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state, deleteWorkers, deleteWorkerGroups } = appState;
    const [activeSubTab, setActiveSubTab] = useState<'list' | 'groups'>('list');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<WorkerStatus | 'ALL'>('ALL');
    const [modeFilter, setModeFilter] = useState<SalaryMode | 'ALL'>('ALL');

    const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
    const [editingWorker, setEditingWorker] = useState<Worker | null>(null);

    const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<WorkerGroup | null>(null);

    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [deleteType, setDeleteType] = useState<'worker' | 'group'>('worker');

    const [isSalaryDetailsModalOpen, setIsSalaryDetailsModalOpen] = useState(false);
    const [selectedWorkerForSalary, setSelectedWorkerForSalary] = useState<Worker | null>(null);

    const groupMap = useMemo(() => {
        const map = new Map<string, WorkerGroup>();
        state.workerGroups.forEach((g) => map.set(g.id, g));
        return map;
    }, [state.workerGroups]);

    // Memoize the worker salaries for display in the list view
    // This now internally uses a state variable to store computed salaries once available
    // for each worker. This avoids the `useMemo` being `async` directly.
    const [computedSalaries, setComputedSalaries] = useState(new Map<string, number | null>());

    useEffect(() => {
        let isMounted = true;
        const newSalariesMap = new Map<string, number | null>();
        
        // Filter active workers for performance, only fetch salary for them
        const activeWorkers = state.workers.filter((w) => w.status === 'ACTIVE');

        activeWorkers.forEach((worker) => {
            appState.getWorkerSalaryDetails(worker.id)
                .then((details) => {
                    if (isMounted) {
                        newSalariesMap.set(worker.id, details ? details.netPayable : 0);
                        // Update state with new map, ensuring we don't overwrite other workers still loading
                        setComputedSalaries((prev) => new Map(prev.set(worker.id, newSalariesMap.get(worker.id))));
                    }
                })
                .catch((error) => {
                    console.error("Error fetching salary for worker:", worker.name, error);
                    if (isMounted) {
                        newSalariesMap.set(worker.id, 0); // Default to 0 on error
                        setComputedSalaries((prev) => new Map(prev.set(worker.id, 0)));
                    }
                });
            // Immediately set to null to indicate loading state
            newSalariesMap.set(worker.id, null);
        });
        setComputedSalaries(newSalariesMap); // Set initial loading states
        
        return () => { isMounted = false; };
    }, [state.workers, appState]);


    const filteredWorkers = useMemo(() => {
        return state.workers.filter((w) => {
            const group = groupMap.get(w.groupId);
            const searchMatch = !searchTerm || w.name.toLowerCase().includes(searchTerm.toLowerCase()) || (group && group.groupName.toLowerCase().includes(searchTerm.toLowerCase()));
            const statusMatch = statusFilter === 'ALL' || w.status === statusFilter;
            const modeMatch = modeFilter === 'ALL' || (group && group.salaryMode === modeFilter);
            return searchMatch && statusMatch && modeMatch;
        });
    }, [state.workers, searchTerm, statusFilter, modeFilter, groupMap]);

    const handleAddWorker = () => {
        setEditingWorker(null);
        setIsWorkerModalOpen(true);
    };

    const handleEditWorker = (worker: Worker) => {
        setEditingWorker(worker);
        setIsWorkerModalOpen(true);
    };

    const handleAddGroup = () => {
        setEditingGroup(null);
        setIsGroupModalOpen(true);
    };

    const handleEditGroup = (group: WorkerGroup) => {
        setEditingGroup(group);
        setIsGroupModalOpen(true);
    };

    const requestDelete = (type: 'worker' | 'group', id: string) => {
        setDeleteType(type);
        setConfirmDeleteId(id);
    };

    const executeDelete = () => {
        if (!confirmDeleteId) return;
        if (deleteType === 'worker') {
            deleteWorkers([confirmDeleteId]);
        } else {
            deleteWorkerGroups([confirmDeleteId]);
        }
        setConfirmDeleteId(null);
        toast(`${deleteType.charAt(0).toUpperCase() + deleteType.slice(1)} deleted successfully.`, 'success');
    };

    const handleRowClick = (worker: Worker) => {
        setSelectedWorkerForSalary(worker);
        setIsSalaryDetailsModalOpen(true);
    };

    const tabs = [
        { id: 'list', label: 'Workers Master' },
        { id: 'groups', label: 'Worker Groups' }
    ];

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:text-dark-text-primary h-10";

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-display font-bold text-text-primary dark:text-dark-text-primary">Workers Management</h1>
                    <p className="text-text-secondary dark:text-dark-text-secondary text-sm">Manage your team, salary groups, and wage configurations.</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <button onClick={handleAddGroup} className="flex-1 md:flex-none px-4 py-2 bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-dark-border transition-all">
                        + Manage Groups
                    </button>
                    <button onClick={handleAddWorker} className="flex-1 md:flex-none px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold shadow-md hover:bg-primary-hover transition-all">
                        + Add Worker
                    </button>
                </div>
            </div>

            <div className="flex justify-start">
                <div className="relative p-1 bg-gray-100 dark:bg-dark-content-area rounded-xl border border-border dark:border-dark-border flex space-x-1">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveSubTab(tab.id as 'list' | 'groups')}
                            className={`relative px-6 py-2 text-sm font-bold rounded-lg transition-all duration-300 ${
                                activeSubTab === tab.id ? 'text-white' : 'text-text-secondary dark:text-dark-text-secondary hover:text-text-primary'
                            }`}
                        >
                            {activeSubTab === tab.id && (
                                <motion.div layoutId="active-worker-subtab" className="absolute inset-0 bg-primary dark:bg-dark-primary rounded-lg shadow-md" transition={{ type: 'spring', stiffness: 350, damping: 30 }} />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                {activeSubTab === 'list' ? (
                    <motion.div key="list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                        <Card title="Workers Master List" contentClassName="p-0">
                            <div className="p-4 border-b border-border dark:border-dark-border grid grid-cols-1 md:grid-cols-4 gap-4">
                                <input type="search" placeholder="Search workers..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={inputClasses} />
                                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className={inputClasses}>
                                    <option value="ALL">All Statuses</option>
                                    <option value="ACTIVE">Active Only</option>
                                    <option value="INACTIVE">Inactive</option>
                                </select>
                                <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value as any)} className={inputClasses}>
                                    <option value="ALL">All Salary Modes</option>
                                    <option value="REGULAR">Regular</option>
                                    <option value="PIECE_RATE">Piece Rate</option>
                                </select>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-row-alt dark:bg-dark-row-alt text-xs text-text-secondary dark:text-dark-text-secondary uppercase">
                                        <tr>
                                            <th className="px-6 py-3">Worker ID</th>
                                            <th className="px-6 py-3">Name</th>
                                            <th className="px-6 py-3">Group</th>
                                            <th className="px-6 py-3">Salary Mode</th>
                                            <th className="px-6 py-3 text-right">Advance Balance</th>
                                            <th className="px-6 py-3 text-center">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border dark:divide-dark-border">
                                        {filteredWorkers.map((w) => {
                                            const group = groupMap.get(w.groupId);
                                            return (
                                                <tr key={w.id} className="hover:bg-gray-50 dark:hover:bg-dark-row-alt transition-colors cursor-pointer" onClick={() => handleRowClick(w)}>
                                                    <td className="px-6 py-4 font-mono text-xs">{w.workerId}</td>
                                                    <td className="px-6 py-4 font-bold text-text-primary dark:text-dark-text-primary">{w.name}</td>
                                                    <td className="px-6 py-4">{group ? group.groupName : 'No Group'}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${group?.salaryMode === 'REGULAR' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                                            {group ? group.salaryMode : '—'}
                                                        </span>
                                                    </td>
                                                    <td className={`px-6 py-4 text-right font-mono font-bold ${w.openingAdvance > 0 ? 'text-negative' : 'text-positive'}`}>
                                                        {formatCurrency(w.openingAdvance)}
                                                    </td>
                                                    <td className="px-6 py-4 text-center">
                                                        <div className="flex justify-center gap-2">
                                                            <button onClick={(e) => { e.stopPropagation(); handleEditWorker(w); }} className="p-1.5 text-text-secondary hover:text-primary transition-colors" title="Edit Worker Profile">
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 9.5-9.5z"/></svg>
                                                            </button>
                                                            <button onClick={(e) => { e.stopPropagation(); requestDelete('worker', w.id); }} className="p-1.5 text-text-secondary hover:text-negative transition-colors" title="Remove Worker">
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {filteredWorkers.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="px-6 py-12 text-center text-text-secondary">No workers match your search criteria.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </motion.div>
                ) : (
                    <motion.div key="groups" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                        <Card title="Worker Groups & Wage Config" contentClassName="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-row-alt dark:bg-dark-row-alt text-xs text-text-secondary dark:text-dark-text-secondary uppercase">
                                        <tr>
                                            <th className="px-6 py-3">Group Name</th>
                                            <th className="px-6 py-3">Salary Mode</th>
                                            <th className="px-6 py-3 text-right">Wage Details</th>
                                            <th className="px-6 py-3 text-center">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border dark:divide-dark-border">
                                        {state.workerGroups.map((g) => (
                                            <tr key={g.id} className="hover:bg-gray-50 dark:hover:bg-dark-row-alt transition-colors">
                                                <td className="px-6 py-4 font-bold text-text-primary dark:text-dark-text-primary">{g.groupName}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${g.salaryMode === 'REGULAR' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                                        {g.salaryMode}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right font-mono">
                                                    {g.salaryMode === 'REGULAR' ? formatCurrency(g.dailyWage || 0) : `${formatCurrency(g.pieceRate || 0)} / ${g.pieceUnit}`}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex justify-center gap-2">
                                                        <button onClick={() => handleEditGroup(g)} className="p-1.5 text-text-secondary hover:text-primary transition-colors" title="Edit Group Settings">
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 9.5-9.5z"/></svg>
                                                            </button>
                                                        <button onClick={() => requestDelete('group', g.id)} className="p-1.5 text-text-secondary hover:text-negative transition-colors" title="Delete Group">
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {isWorkerModalOpen && (
                <WorkerMasterModal
                    isOpen={isWorkerModalOpen}
                    onClose={() => setIsWorkerModalOpen(false)}
                    appState={appState}
                    workerToEdit={editingWorker}
                />
            )}

            {isGroupModalOpen && (
                <WorkerGroupModal
                    isOpen={isGroupModalOpen}
                    onClose={() => setIsGroupModalOpen(false)}
                    appState={appState}
                    groupToEdit={editingGroup}
                />
            )}

            {confirmDeleteId && (
                <ConfirmationModal
                    isOpen={!!confirmDeleteId}
                    onClose={() => setConfirmDeleteId(null)}
                    onConfirm={executeDelete}
                    title={deleteType === 'worker' ? "Remove Worker Profile" : "Delete Worker Group"}
                    variant="destructive"
                    confirmText="Delete permanently"
                >
                    <p>Are you sure you want to permanently remove this {deleteType}? This action cannot be reversed and may impact historical data reports.</p>
                </ConfirmationModal>
            )}

            {selectedWorkerForSalary && (
                <WorkerSalaryDetailsModal
                    isOpen={isSalaryDetailsModalOpen}
                    onClose={() => setIsSalaryDetailsModalOpen(false)}
                    workerId={selectedWorkerForSalary.id}
                    appState={appState}
                />
            )}
        </div>
    );
};