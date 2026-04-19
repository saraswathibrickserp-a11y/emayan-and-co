
import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, Supervisor, GovPage } from '../../types';
import { formatDate, formatCurrency } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { ProjectLinkSupervisorModal } from '../../components/ProjectLinkSupervisorModal';
import { ExportButton, ExportColumn } from '../../components/ExportButton';

// Icons
const UnlinkIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18.5 14.5-4-4 4-4"/><path d="m11.5 14.5-4-4 4-4"/><path d="M14 11h-1"/><path d="M8 11H7"/></svg>;

interface ProjectSupervisorsProps {
    project: Project;
    appState: GovAppStateHook;
    setActivePage: (page: GovPage) => void;
    filters: { searchTerm: string; };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectSupervisorsProps['filters']) => void;
    onSortChange: (sort: ProjectSupervisorsProps['sort']) => void;
}

export const ProjectSupervisors: React.FC<ProjectSupervisorsProps> = ({ project, appState, setActivePage, filters, sort, onFilterChange, onSortChange }) => {
    const { state, unlinkSupervisorFromProject } = appState;
    
    const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [isConfirmUnlinkOpen, setIsConfirmUnlinkOpen] = useState<string | null>(null);

    const supervisorStats = useMemo(() => {
        const stats = new Map<string, { lastActivityDate: string; lastClosingBalance: number }>();
        const sortedLedgers = state.ledgers
            .filter(l => l.project_id === project.id)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.id.localeCompare(a.id));
        
        for (const ledger of sortedLedgers) {
            if (ledger.supervisor_id && !stats.has(ledger.supervisor_id)) {
                stats.set(ledger.supervisor_id, {
                    lastActivityDate: ledger.date,
                    lastClosingBalance: ledger.closing_balance,
                });
            }
        }
        return stats;
    }, [state.ledgers, project.id]);

    const linkedSupervisors = useMemo(() => {
        // Safe access to supervisor_ids
        const linked = (project.supervisor_ids || [])
            .map(id => state.supervisors.find(s => s.id === id))
            .filter((s): s is Supervisor => !!s);

        let filtered = linked.filter(s => !filters.searchTerm || s.name.toLowerCase().includes(filters.searchTerm.toLowerCase()));

        return filtered.sort((a,b) => {
            const valA = sort.key === 'name' ? a.name : supervisorStats.get(a.id)?.[sort.key as 'lastActivityDate' | 'lastClosingBalance'];
            const valB = sort.key === 'name' ? b.name : supervisorStats.get(b.id)?.[sort.key as 'lastActivityDate' | 'lastClosingBalance'];
    
            if (typeof valA === 'string' && typeof valB === 'string') {
                return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            }
            
            const numA = typeof valA === 'number' ? valA : 0;
            const numB = typeof valB === 'number' ? valB : 0;
            
            return sort.order === 'asc' ? numA - numB : numB - numA;
        });
    }, [project.supervisor_ids, state.supervisors, filters.searchTerm, sort, supervisorStats]);
    
    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleUnlink = (supervisorId: string) => {
        unlinkSupervisorFromProject(project.id, supervisorId);
        setIsConfirmUnlinkOpen(null);
    };

    const exportColumns: ExportColumn<Supervisor>[] = [
        { header: 'Name', accessor: s => s.name },
        { header: 'Phone', accessor: s => s.phone || '' },
        { header: 'Email', accessor: s => s.email || '' },
        { header: 'Last Activity Date', accessor: s => { const stat = supervisorStats.get(s.id); return stat ? formatDate(stat.lastActivityDate) : ''; } },
        { header: 'Last Closing Balance (₹)', accessor: s => supervisorStats.get(s.id)?.lastClosingBalance || 0 },
    ];

    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";
    const controlClasses = "text-sm font-medium bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";

    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Action Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                 <div className="flex flex-wrap items-center gap-4 w-full md:w-auto flex-1">
                    <input type="search" placeholder="Search supervisors..." value={filters.searchTerm} onChange={e => onFilterChange({searchTerm: e.target.value})} className={`${controlClasses} flex-grow md:max-w-xs`} />
                </div>
                 <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    <button onClick={() => setActivePage('Supervisors')} className="text-sm bg-gray-100 dark:bg-gray-800 text-gov-grey dark:text-gray-300 font-semibold py-2 px-3 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors whitespace-nowrap">
                        Manage Master List
                    </button>
                    <ExportButton allData={linkedSupervisors} dataIdKey="id" columns={exportColumns} fileNamePrefix={`Supervisors_${project.name}`} reportTitle="Project Supervisors" />
                    <button onClick={() => setIsLinkModalOpen(true)} className={primaryButtonClasses}>+ Assign Supervisor</button>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('name')}>Name <SortIndicator sortKey="name"/></th>
                                <th className="p-4">Contact</th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('lastActivityDate')}>Last Activity <SortIndicator sortKey="lastActivityDate"/></th>
                                <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('lastClosingBalance')}>Last Closing Balance (₹) <SortIndicator sortKey="lastClosingBalance"/></th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {linkedSupervisors.map(s => {
                                const stats = supervisorStats.get(s.id);
                                const menuItems = [
                                    { label: 'Unlink from Project', icon: <UnlinkIcon />, action: () => setIsConfirmUnlinkOpen(s.id), className: 'text-gov-danger' },
                                ];
                                return (
                                <tr key={s.id} className="even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors">
                                    <td className="p-4 font-medium text-gray-900 dark:text-white">{s.name}</td>
                                    <td className="p-4">
                                        <p className="text-gray-800 dark:text-white">{s.phone || '-'}</p>
                                        <p className="text-xs text-gov-grey dark:text-gray-400">{s.email}</p>
                                    </td>
                                    <td className="p-4 text-gray-700 dark:text-gray-300">{stats?.lastActivityDate ? formatDate(stats.lastActivityDate) : '-'}</td>
                                    <td className={`p-4 text-right font-mono font-semibold ${stats && stats.lastClosingBalance < 0 ? 'text-gov-danger' : 'text-gray-900 dark:text-white'}`}>{stats ? formatCurrency(stats.lastClosingBalance) : '-'}</td>
                                    <td className="p-4 text-center"><ActionsMenu items={menuItems} isOpen={activeMenuId === s.id} onToggle={() => setActiveMenuId(activeMenuId === s.id ? null : s.id)} onClose={() => setActiveMenuId(null)} /></td>
                                </tr>
                            )})}
                            {linkedSupervisors.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="text-center py-12 text-gov-grey dark:text-gray-400">
                                        <p className="font-semibold">No supervisors linked to this project.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isLinkModalOpen && (
                <ProjectLinkSupervisorModal isOpen={isLinkModalOpen} onClose={() => setIsLinkModalOpen(false)} appState={appState} project={project} />
            )}
             {isConfirmUnlinkOpen && (
                <ConfirmationModal isOpen={!!isConfirmUnlinkOpen} onClose={() => setIsConfirmUnlinkOpen(null)} onConfirm={() => handleUnlink(isConfirmUnlinkOpen)} title="Confirm Unlink" variant="destructive" confirmText="Unlink">
                    <p>Are you sure you want to unlink this supervisor from the project?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};
