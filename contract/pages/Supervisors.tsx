
import React, { useState, useMemo, useRef } from 'react';
import { GovAppStateHook, Supervisor } from '../types';
import { Card } from '../../components/Card';
import { formatDate, formatCurrency } from '../../utils/formatters';
import { Checkbox } from '../../components/Checkbox';
import { BulkActionsToolbar } from '../../components/BulkActionsToolbar';
import { ActionsMenu } from '../../components/ActionsMenu';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { SupervisorModal } from '../components/SupervisorModal';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface SupervisorsProps {
    appState: GovAppStateHook;
}

export const Supervisors: React.FC<SupervisorsProps> = ({ appState }) => {
    const { state, deleteSupervisors } = appState;
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSupervisor, setEditingSupervisor] = useState<Supervisor | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    
    const headerCheckboxRef = useRef<HTMLInputElement>(null);

    const supervisorStats = useMemo(() => {
        const stats = new Map<string, { lastActivityDate: string; lastClosingBalance: number; projectCount: number }>();
        
        state.supervisors.forEach(s => {
            const projectCount = state.projects.filter(p => p.supervisor_ids.includes(s.id)).length;
            stats.set(s.id, { projectCount, lastActivityDate: '', lastClosingBalance: 0 });
        });

        const sortedLedgers = [...state.ledgers].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.id.localeCompare(a.id));
        
        const lastBalances = new Map<string, { date: string, balance: number }>();
        for (const ledger of sortedLedgers) {
            if (ledger.supervisor_id && !lastBalances.has(ledger.supervisor_id)) {
                lastBalances.set(ledger.supervisor_id, { date: ledger.date, balance: ledger.closing_balance });
            }
        }
        
        lastBalances.forEach((data, supervisorId) => {
            const stat = stats.get(supervisorId);
            if(stat) {
                stat.lastActivityDate = data.date;
                stat.lastClosingBalance = data.balance;
            }
        });

        return stats;
    }, [state.ledgers, state.supervisors, state.projects]);

    const filteredAndSortedSupervisors = useMemo(() => {
        let items = state.supervisors.filter(s => {
            const searchLower = searchTerm.toLowerCase();
            return !searchTerm || 
                s.name.toLowerCase().includes(searchLower) ||
                (s.phone && s.phone.includes(searchLower)) ||
                (s.email && s.email.toLowerCase().includes(searchLower));
        });
        return items.sort((a,b) => (a.name || '').localeCompare(b.name || ''));
    }, [state.supervisors, searchTerm]);
    
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedSupervisors.map(s => s.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleAddNew = () => { setEditingSupervisor(null); setIsModalOpen(true); };
    const handleEdit = (supervisor: Supervisor) => { setEditingSupervisor(supervisor); setIsModalOpen(true); setActiveMenuId(null); };
    const handleDeleteSelected = () => { deleteSupervisors(selectedIds); setSelectedIds([]); setIsConfirmModalOpen(false); };
    const handleDelete = (id: string) => { setConfirmDeleteId(id); setActiveMenuId(null); };
    const executeDelete = () => { if (confirmDeleteId) { deleteSupervisors([confirmDeleteId]); setConfirmDeleteId(null); } };
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };
    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredAndSortedSupervisors.map(s => s.id));
        setIsAllSelected(true);
    };
    
    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredAndSortedSupervisors.length;
    const isAllSelectedHeader = filteredAndSortedSupervisors.length > 0 && selectedIds.length === filteredAndSortedSupervisors.length;
    
    const controlClasses = "text-sm font-medium bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition";
    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md";

    return (
        <div className="space-y-6">
            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={filteredAndSortedSupervisors.length}
                onClearSelection={handleClearSelection}
                onSelectAll={handleSelectAllAcrossPages}
                isAllSelected={isAllSelected}
                isProcessing={isProcessing}
            >
                 <button
                    onClick={() => setIsConfirmModalOpen(true)}
                    className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"
                    title="Delete selected items"
                >
                    <TrashIcon />
                    <span className="hidden sm:inline">Delete</span>
                </button>
            </BulkActionsToolbar>

            <Card title={`Supervisors (${filteredAndSortedSupervisors.length})`} contentClassName="p-0">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center gap-4">
                    <input type="search" placeholder="Search by name, phone, email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={`${controlClasses} w-full max-w-xs`} />
                    <button onClick={handleAddNew} className={primaryButtonClasses}>+ Add Supervisor</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                                <th className="p-4">Name</th><th className="p-4">Contact</th>
                                <th className="p-4">Projects</th><th className="p-4">Last Activity</th>
                                <th className="p-4 text-right">Last Closing Balance (₹)</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredAndSortedSupervisors.map(s => {
                                const stats = supervisorStats.get(s.id);
                                const menuItems = [
                                    { label: 'Edit', icon: <EditIcon />, action: () => handleEdit(s) },
                                    { type: 'divider' as const },
                                    { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(s.id), className: 'text-gov-danger' },
                                ];
                                return (
                                <tr key={s.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(s.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(s.id)} onChange={() => handleSelectOne(s.id)} /></td>
                                    <td className="p-4 font-medium">{s.name}</td>
                                    <td className="p-4"><p>{s.phone || '-'}</p><p className="text-xs text-gov-grey dark:text-gray-400">{s.email}</p></td>
                                    <td className="p-4 text-center">{stats?.projectCount || 0}</td>
                                    <td className="p-4">{stats?.lastActivityDate ? formatDate(stats.lastActivityDate) : '-'}</td>
                                    <td className={`p-4 text-right font-mono font-semibold ${stats && stats.lastClosingBalance < 0 ? 'text-gov-danger' : ''}`}>{stats ? formatCurrency(stats.lastClosingBalance) : '-'}</td>
                                    <td className="p-4 text-center"><ActionsMenu items={menuItems} isOpen={activeMenuId === s.id} onToggle={() => setActiveMenuId(activeMenuId === s.id ? null : s.id)} onClose={() => setActiveMenuId(null)} /></td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                     {filteredAndSortedSupervisors.length === 0 && <div className="text-center py-12 text-gov-grey dark:text-gray-400"><p>No supervisors found.</p></div>}
                </div>
            </Card>
            {isModalOpen && <SupervisorModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} appState={appState} supervisorToEdit={editingSupervisor} />}
            {isConfirmModalOpen && <ConfirmationModal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                <p>Are you sure you want to delete {selectedIds.length} supervisor(s)? This action will be blocked if a supervisor is currently assigned to any project.</p>
                <p className="mt-2 text-sm text-gov-grey">Associated records like past ledger entries will be unlinked.</p>
            </ConfirmationModal>}
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                <p>Are you sure you want to delete this supervisor? This action will be blocked if the supervisor is currently assigned to any project.</p>
                <p className="mt-2 text-sm text-gov-grey">Associated records like past ledger entries will be unlinked.</p>
            </ConfirmationModal>}
        </div>
    );
};
