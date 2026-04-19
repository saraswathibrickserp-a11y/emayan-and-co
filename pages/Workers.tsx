import React, { useState, useMemo } from 'react';
import { Card } from '../components/Card';
import { AppStateHook, Worker, WorkerGroup, WorkerStatus, SalaryMode } from '../types';
import { formatCurrency } from '../utils/formatters';
import { WorkerMasterModal } from '../components/WorkerMasterModal';
import { WorkerGroupModal } from '../components/WorkerGroupModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { toast } from '../utils/toast';
import { WorkerSalaryDetailsModal } from '../components/WorkerSalaryDetailsModal';
import { WorkerSalaryPaymentModal } from '../components/WorkerSalaryPaymentModal';
import { motion, AnimatePresence } from 'framer-motion';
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
    const [isPaySalaryModalOpen, setIsPaySalaryModalOpen] = useState(false);
    const [workerToPaySalary, setWorkerToPaySalary] = useState<Worker | null>(null);

    const groupMap = useMemo(() => {
        if (!state) return new Map<string, WorkerGroup>();
        const map = new Map<string, WorkerGroup>();
        state.workerGroups.forEach((g) => map.set(g.id, g));
        return map;
    }, [state?.workerGroups]);

    // Instant Synchronous Salary Estimates based on current state
    const workerSalaries = useMemo(() => {
        const salariesMap = new Map<string, { currentUnpaid: number; advanceBalance: number }>();
        if (!state) return salariesMap;
        
        state.workers.forEach(worker => {
            // 1. Calculate Gross from Attendance
            const attEarnings = state.attendanceRecords
                .filter(r => r.workerId === worker.id)
                .reduce((sum, record) => {
                    const isPresent = ['Present', 'Load', 'Production', 'Loading', 'Unloading', 'Loading & Unloading', 'Crane'].includes(record.status);
                    const days = isPresent ? 1 : record.status === 'Half Day' ? 0.5 : 0;
                    return sum + (worker.salaryMode === 'REGULAR' ? (days * worker.dailyWage) : 0);
                }, 0);

            // 2. Calculate Gross from Production (Piece Rate)
            const prodEarnings = state.productionRuns
                .filter(run => (run.assignedWorkers || []).some(aw => aw.worker_id === worker.id))
                .reduce((sum, run) => {
                    const totalBatchWorkers = (run.assignedWorkers || []).length;
                    const amount = (worker.salaryMode === 'PIECE_RATE' && totalBatchWorkers > 0) 
                        ? (run.bricksProduced * worker.pieceRate) / totalBatchWorkers 
                        : 0;
                    return sum + amount;
                }, 0);

            // 3. Calculate Gross from Sales (Incentives)
            const salesEarnings = state.sales
                .filter(sale => sale.labourType !== 'Nil' && ((sale.assignedWorkers || []).some(aw => aw.worker_id === worker.id) || sale.driverId === worker.id))
                .reduce((sum, sale) => {
                    const totalWorkers = (sale.assignedWorkers || []).length + (sale.driverId ? 1 : 0);
                    return sum + (totalWorkers > 0 ? ((sale.bricksSold || 0) * (sale.pieceRate || 0)) / totalWorkers : 0);
                }, 0);

            const totalPotentialGross = attEarnings + prodEarnings + salesEarnings;
            const totalGrossPaid = state.salaryRecords
                .filter(s => s.worker_id === worker.id)
                .reduce((sum, rec) => sum + (rec.gross_salary || rec.salary), 0);

            const currentUnpaid = Math.max(0, totalPotentialGross - totalGrossPaid);

            // 4. Calculate Advance Balance
            const totalAdvances = state.workerAdvances
                .filter(a => a.workerId === worker.id)
                .reduce((sum, a) => sum + a.amount, 0);
            const totalRecovered = state.salaryRecords
                .filter(s => s.worker_id === worker.id)
                .reduce((sum, s) => sum + (s.advance_deducted || 0), 0);
            const advanceBalance = worker.openingAdvance + totalAdvances - totalRecovered;

            salariesMap.set(worker.id, { currentUnpaid, advanceBalance });
        });

        return salariesMap;
    }, [state?.workers, state?.attendanceRecords, state?.productionRuns, state?.sales, state?.salaryRecords, state?.workerAdvances]);

    const filteredWorkers = useMemo(() => {
        if (!state) return [];
        return state.workers.filter((w) => {
            const group = groupMap.get(w.groupId || '');
            const searchLower = searchTerm.toLowerCase();
            const searchMatch = !searchTerm || 
                (w.name || '').toLowerCase().includes(searchLower) || 
                (group?.groupName || '').toLowerCase().includes(searchLower);
            const statusMatch = statusFilter === 'ALL' || w.status === statusFilter;
            const modeMatch = modeFilter === 'ALL' || w.salaryMode === modeFilter;
            return searchMatch && statusMatch && modeMatch;
        });
    }, [state?.workers, searchTerm, statusFilter, modeFilter, groupMap]);

    const handleRowClick = (worker: Worker) => {
        setSelectedWorkerForSalary(worker);
        setIsSalaryDetailsModalOpen(true);
    };

    const handlePaySalaryClick = (worker: Worker) => {
        setWorkerToPaySalary(worker);
        setIsPaySalaryModalOpen(true);
    };

    const tabs = [
        { id: 'list', label: 'Workers Master' },
        { id: 'groups', label: 'Organization Groups' }
    ];

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary dark:text-dark-text-primary h-10 transition-all placeholder:text-gray-400";

    if (!state) return <Spinner />;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary tracking-tight">Workers Management</h1>
                    <p className="text-gray-500 dark:text-dark-text-secondary text-sm">Manage team profiles, wage types, and historical data.</p>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                    <button onClick={() => setIsGroupModalOpen(true)} className="flex-1 md:flex-none px-5 py-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-lg text-[11px] font-bold uppercase tracking-widest text-gray-600 dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-border transition-all shadow-sm">
                        + Groups
                    </button>
                    <button onClick={() => setIsWorkerModalOpen(true)} className="flex-1 md:flex-none px-6 py-2 bg-primary text-white rounded-lg text-[11px] font-bold uppercase tracking-widest shadow-md hover:bg-primary-hover transition-all">
                        + Add Worker
                    </button>
                </div>
            </div>

            <div className="flex justify-start">
                <div className="relative p-1 bg-gray-100/80 dark:bg-dark-content-area rounded-xl border border-gray-100 dark:border-dark-border flex space-x-0.5">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveSubTab(tab.id as any)}
                            className={`relative px-6 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all ${
                                activeSubTab === tab.id ? 'text-white' : 'text-gray-500 dark:text-dark-text-secondary hover:text-gray-900'
                            }`}
                        >
                            {activeSubTab === tab.id && (
                                <motion.div
                                    layoutId="workers-view-pill"
                                    className="absolute inset-0 bg-primary dark:bg-dark-primary rounded-lg shadow-sm"
                                    transition={{ type: "spring", bounce: 0.1, duration: 0.35 }}
                                />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                {activeSubTab === 'list' ? (
                    <motion.div
                        key="list"
                        initial={{ opacity: 0, x: 5 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -5 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-6"
                    >
                        <Card title="Worker Records" contentClassName="p-0">
                            <div className="p-4 border-b border-gray-100 dark:border-dark-border grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-50/30 dark:bg-transparent">
                                <div className="relative">
                                    <input type="search" placeholder="Search workers..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={inputClasses} />
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                                        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                                    </div>
                                </div>
                                <div className="relative">
                                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className={inputClasses}>
                                        <option value="ALL">All Statuses</option>
                                        <option value="ACTIVE">Active Only</option>
                                        <option value="INACTIVE">Inactive</option>
                                    </select>
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                        <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                                    </div>
                                </div>
                                <div className="relative">
                                    <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value as any)} className={inputClasses}>
                                        <option value="ALL">All Salary Modes</option>
                                        <option value="REGULAR">Daily Wage</option>
                                        <option value="PIECE_RATE">Piece Rate</option>
                                    </select>
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                        <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                                    </div>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50/80 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-gray-500 dark:text-dark-text-secondary tracking-widest border-b border-gray-100 dark:border-dark-border">
                                        <tr>
                                            <th className="px-6 py-4">ID</th>
                                            <th className="px-6 py-4">Worker Name</th>
                                            <th className="px-6 py-4">Salary Config</th>
                                            <th className="px-6 py-4">Pending Earned (₹)</th>
                                            <th className="px-6 py-4 text-right">Advance Bal.</th>
                                            <th className="px-6 py-4 text-center">Actions</th>
                                            <th className="px-6 py-4 text-center">Payout</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
                                        {filteredWorkers.length > 0 ? filteredWorkers.map((w) => {
                                            const salaryData = workerSalaries.get(w.id) || { currentUnpaid: 0, advanceBalance: 0 };
                                            return (
                                                <tr key={w.id} className="hover:bg-gray-50/50 dark:hover:bg-dark-row-alt transition-colors cursor-pointer" onClick={() => handleRowClick(w)}>
                                                    <td className="px-6 py-4 font-mono text-xs text-gray-400 dark:text-dark-text-secondary">{w.workerId}</td>
                                                    <td className="px-6 py-4">
                                                        <div className="font-bold text-gray-900 dark:text-dark-text-primary">{w.name}</div>
                                                        <div className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">{w.designation || 'General'}</div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${w.salaryMode === 'REGULAR' ? 'bg-blue-50 text-blue-600 border border-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:border-none' : 'bg-purple-50 text-purple-600 border border-purple-100 dark:bg-purple-900/30 dark:text-purple-300 dark:border-none'}`}>
                                                            {w.salaryMode === 'REGULAR' ? 'Daily' : 'Piece'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="font-mono font-bold text-gray-900 dark:text-dark-text-primary">{formatCurrency(salaryData.currentUnpaid)}</span>
                                                    </td>
                                                    <td className={`px-6 py-4 text-right font-mono font-bold ${salaryData.advanceBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                        {formatCurrency(salaryData.advanceBalance)}
                                                    </td>
                                                    <td className="px-6 py-4 text-center" onClick={e => e.stopPropagation()}>
                                                        <div className="flex justify-center gap-2">
                                                            <button onClick={() => { setEditingWorker(w); setIsWorkerModalOpen(true); }} className="p-2 text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-dark-border rounded-lg transition-all">
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 9.5-9.5z"/></svg>
                                                            </button>
                                                            <button onClick={() => { setDeleteType('worker'); setConfirmDeleteId(w.id); }} className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-dark-border rounded-lg transition-all">
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                                            </button>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-center" onClick={e => e.stopPropagation()}>
                                                        <button 
                                                            onClick={() => handlePaySalaryClick(w)}
                                                            className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${salaryData.currentUnpaid <= 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'}`}
                                                            disabled={salaryData.currentUnpaid <= 0}
                                                        >
                                                            {salaryData.currentUnpaid <= 0 ? 'Paid' : 'Pay Now'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        }) : (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center justify-center text-gray-400 dark:text-dark-text-secondary/40">
                                                        <svg className="w-12 h-12 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                                                        <p className="font-bold italic uppercase tracking-widest text-xs">No worker records found</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </motion.div>
                ) : (
                    <motion.div
                        key="groups"
                        initial={{ opacity: 0, x: 5 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -5 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-6"
                    >
                        <Card title="Organization Groups" contentClassName="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50/80 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-gray-500 dark:text-dark-text-secondary tracking-widest border-b border-gray-100 dark:border-dark-border">
                                        <tr>
                                            <th className="px-6 py-4">Group Name</th>
                                            <th className="px-6 py-4 text-right">Count</th>
                                            <th className="px-6 py-4 text-center">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
                                        {state.workerGroups.length > 0 ? state.workerGroups.map((g) => (
                                            <tr key={g.id} className="hover:bg-gray-50/50 dark:hover:bg-dark-row-alt transition-colors">
                                                <td className="px-6 py-4 font-bold text-gray-900 dark:text-dark-text-primary">{g.groupName}</td>
                                                <td className="px-6 py-4 text-right font-mono font-bold text-gray-900 dark:text-dark-text-primary">
                                                    {state.workers.filter(w => w.groupId === g.id).length}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex justify-center gap-2">
                                                        <button onClick={() => { setEditingGroup(g); setIsGroupModalOpen(true); }} className="p-2 text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-dark-border rounded-lg transition-all"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                                                        <button onClick={() => { setDeleteType('group'); setConfirmDeleteId(g.id); }} className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-dark-border rounded-lg transition-all"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan={3} className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center justify-center text-gray-400 dark:text-dark-text-secondary/40">
                                                        <svg className="w-12 h-12 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
                                                        <p className="font-bold italic uppercase tracking-widest text-xs">No groups defined</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {isWorkerModalOpen && <WorkerMasterModal isOpen={isWorkerModalOpen} onClose={() => setIsWorkerModalOpen(false)} appState={appState} workerToEdit={editingWorker} />}
            {isGroupModalOpen && <WorkerGroupModal isOpen={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} appState={appState} groupToEdit={editingGroup} />}
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={() => { if(deleteType==='worker') deleteWorkers([confirmDeleteId]); else deleteWorkerGroups([confirmDeleteId]); setConfirmDeleteId(null); }} title="Confirm Delete" variant="destructive" />}
            {isSalaryDetailsModalOpen && selectedWorkerForSalary && <WorkerSalaryDetailsModal isOpen={isSalaryDetailsModalOpen} onClose={() => setIsSalaryDetailsModalOpen(false)} workerId={selectedWorkerForSalary.id} appState={appState} />}
            {isPaySalaryModalOpen && workerToPaySalary && <WorkerSalaryPaymentModal isOpen={isPaySalaryModalOpen} onClose={() => setIsPaySalaryModalOpen(false)} worker={workerToPaySalary} appState={appState} onPaymentSuccess={() => setIsPaySalaryModalOpen(false)} />}
        </div>
    );
};