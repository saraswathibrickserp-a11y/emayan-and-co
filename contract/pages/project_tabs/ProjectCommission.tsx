import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, Commission, CommissionStatus } from '../../types';
import { Card } from '../../../components/Card';
import { formatDate, formatCurrency, formatNumber } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { useCountUp } from '../../../hooks/useCountUp';
import { ExportButton, ExportColumn } from '../../components/ExportButton';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProjectCommissionProps {
    project: Project;
    appState: GovAppStateHook;
    onAddCommission: () => void;
    onEditCommission: (commission: Commission) => void;
    filters: { searchTerm: string; dateFilter: { start: string, end: string }; statusFilter: CommissionStatus | 'All' };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectCommissionProps['filters']) => void;
    onSortChange: (sort: ProjectCommissionProps['sort']) => void;
}

const SummaryCard: React.FC<{ title: string; value: number; isCurrency: boolean; suffix?: string }> = ({ title, value, isCurrency, suffix }) => {
    const animatedValue = useCountUp(value, 1000);
    const displayValue = isCurrency ? formatCurrency(animatedValue) : formatNumber(animatedValue, suffix ? 2 : 0);
    return (
        <div className="p-4 sm:p-5 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden flex-1">
            <h3 className="text-xs sm:text-sm text-gov-grey dark:text-gray-400 truncate">{title}</h3>
            <p className="text-lg sm:text-2xl font-bold font-mono mt-1 truncate">{displayValue}{suffix}</p>
        </div>
    );
};

const StatusPill: React.FC<{ status: CommissionStatus }> = ({ status }) => {
    const colorMap: Record<CommissionStatus, string> = {
        [CommissionStatus.PAID]: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
        [CommissionStatus.PENDING]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
    };
    return <span className={`px-2 py-1 text-[10px] sm:text-xs font-bold rounded-full uppercase tracking-wide ${colorMap[status]}`}>{status}</span>;
};


export const ProjectCommission: React.FC<ProjectCommissionProps> = ({ project, appState, onAddCommission, onEditCommission, filters, sort, onFilterChange, onSortChange }) => {
    const { state, deleteCommissions } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);

    const projectCommissions = useMemo(() => {
        return state.commissions.filter(c => c.project_id === project.id);
    }, [state.commissions, project.id]);
    
    const filteredCommissions = useMemo(() => {
        let items = projectCommissions.filter(c => {
            const searchMatch = !filters.searchTerm || c.person_name.toLowerCase().includes(filters.searchTerm.toLowerCase()) || c.description.toLowerCase().includes(filters.searchTerm.toLowerCase());
            const statusMatch = filters.statusFilter === 'All' || c.status === filters.statusFilter;
            return searchMatch && statusMatch;
        });
        
        return items.sort((a,b) => {
            const valA = a[sort.key as keyof Commission] || 0;
            const valB = b[sort.key as keyof Commission] || 0;

            if (typeof valA === 'string' && typeof valB === 'string') {
                if (sort.key === 'date') {
                    return sort.order === 'asc' ? new Date(valA).getTime() - new Date(valB).getTime() : new Date(valB).getTime() - new Date(a.date).getTime();
                }
                return sort.order === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
            }
            if (typeof valA === 'number' && typeof valB === 'number') {
                return sort.order === 'asc' ? valA - valB : valB - valA;
            }
            return 0;
        });

    }, [projectCommissions, filters, sort]);
    
    const summary = useMemo(() => {
        const totalPaid = projectCommissions.filter(c => c.status === CommissionStatus.PAID).reduce((sum, c) => sum + c.amount, 0);
        const totalPending = projectCommissions.filter(c => c.status === CommissionStatus.PENDING).reduce((sum, c) => sum + c.amount, 0);
        const totalExpenses = state.other_expenses.filter(e => e.project_id === project.id).reduce((sum, e) => sum + e.amount, 0); 
        const commissionPercentage = totalExpenses > 0 ? (totalPaid / totalExpenses) * 100 : 0;
        return { totalPaid, totalPending, commissionPercentage };
    }, [projectCommissions, state.other_expenses, project.id]);

    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredCommissions.map(c => c.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deleteCommissions(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredCommissions.map(c => c.id));
        setIsAllSelected(true);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteCommissions([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredCommissions.length;
    const isAllSelectedHeader = filteredCommissions.length > 0 && selectedIds.length === filteredCommissions.length;
    
    const exportColumns: ExportColumn<Commission>[] = [
        { header: 'Date', accessor: c => formatDate(c.date) },
        { header: 'Person', accessor: c => c.person_name },
        { header: 'Role', accessor: c => c.role },
        { header: 'Type', accessor: c => c.commission_type },
        { header: 'Description', accessor: c => c.description },
        { header: 'Amount (₹)', accessor: c => c.amount },
        { header: 'Status', accessor: c => c.status },
        { header: 'Paid Date', accessor: c => c.paid_date ? formatDate(c.paid_date) : '' },
    ];
    
    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";
    const controlClasses = "text-sm font-medium bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";

    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            <div className="flex flex-wrap gap-3 sm:gap-4">
                <SummaryCard title="Paid" value={summary.totalPaid} isCurrency={true} />
                <SummaryCard title="Pending" value={summary.totalPending} isCurrency={true} />
            </div>

            {/* Action Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto flex-1">
                    <input type="search" placeholder="Search person..." value={filters.searchTerm} onChange={e => onFilterChange({ ...filters, searchTerm: e.target.value })} className={`${controlClasses} flex-grow md:flex-none h-[44px]`} />
                    <select value={filters.statusFilter} onChange={e => onFilterChange({ ...filters, statusFilter: e.target.value as any })} className={`${controlClasses} flex-grow md:flex-none h-[44px]`}>
                        <option value="All">All Status</option>
                        {Object.values(CommissionStatus).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                 <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
                    <ExportButton allData={filteredCommissions} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`Commission_${project.name}`} reportTitle="Commission Report" project={project} filters={{ Status: filters.statusFilter }} />
                    <button onClick={onAddCommission} className={primaryButtonClasses + " h-[44px]"}>+ Add Commission</button>
                </div>
            </div>
            
            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={filteredCommissions.length}
                onClearSelection={handleClearSelection}
                onSelectAll={handleSelectAllAcrossPages}
                isAllSelected={isAllSelected}
            >
                <button
                    onClick={() => setIsConfirmDeleteOpen(true)}
                    className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all h-[44px]"
                >
                    <TrashIcon /> <span className="hidden sm:inline">Delete</span>
                </button>
            </BulkActionsToolbar>

            {/* Desktop Table View */}
            <div className="hidden md:block flex-1 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll}/></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date <SortIndicator sortKey="date"/></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('person_name')}>Person <SortIndicator sortKey="person_name"/></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('amount')}>Amount (₹) <SortIndicator sortKey="amount"/></th>
                                <th className="p-4">Status</th>
                                <th className="p-4">Paid On</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredCommissions.map(c => {
                                const menuItems = [
                                    {label: 'Edit', icon: <EditIcon/>, action: () => onEditCommission(c)},
                                    {type: 'divider' as const},
                                    {label: 'Delete', icon: <TrashIcon/>, action: () => handleDelete(c.id), className: 'text-gov-danger'},
                                ];
                                return (
                                <tr key={c.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(c.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(c.id)} onChange={() => handleSelectOne(c.id)}/></td>
                                    <td className="p-4 whitespace-nowrap text-gray-900 dark:text-white">{formatDate(c.date)}</td>
                                    <td className="p-4 font-medium text-gray-900 dark:text-white">{c.person_name} <span className="text-xs text-gov-grey">({c.role})</span></td>
                                    <td className="p-4 font-mono font-semibold text-gray-900 dark:text-white">{formatCurrency(c.amount)}</td>
                                    <td className="p-4"><StatusPill status={c.status}/></td>
                                    <td className="p-4 text-gray-600 dark:text-gray-400">{c.paid_date ? formatDate(c.paid_date) : '-'}</td>
                                    <td className="p-4 text-center"><ActionsMenu items={menuItems} isOpen={activeMenuId === c.id} onToggle={() => setActiveMenuId(activeMenuId === c.id ? null : c.id)} onClose={() => setActiveMenuId(null)}/></td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden flex-1 overflow-y-auto space-y-4">
                {filteredCommissions.map(c => {
                    const isSelected = selectedIds.includes(c.id);
                    return (
                        <div 
                            key={c.id} 
                            onClick={() => handleSelectOne(c.id)}
                            className={`p-4 rounded-2xl border transition-all ${isSelected ? 'border-gov-orange bg-gov-orange/5 ring-1 ring-gov-orange' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-card'}`}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <Checkbox checked={isSelected} onChange={() => handleSelectOne(c.id)} />
                                    </div>
                                    <StatusPill status={c.status} />
                                </div>
                                <span className="text-xs font-bold font-mono text-gray-500">{formatDate(c.date)}</span>
                            </div>
                            
                            <h4 className="font-bold text-gray-900 dark:text-white text-lg leading-tight mb-1">{c.person_name}</h4>
                            <p className="text-sm text-gray-500 mb-4">{c.role} • {c.commission_type}</p>
                            
                            <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-800 pt-3">
                                <div className="text-2xl font-black font-mono text-gov-black dark:text-white">
                                    {formatCurrency(c.amount)}
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <ActionsMenu 
                                        items={[
                                            { label: 'Edit', icon: <EditIcon />, action: () => onEditCommission(c) },
                                            { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(c.id), className: 'text-gov-danger' },
                                        ]} 
                                        isOpen={activeMenuId === c.id} 
                                        onToggle={() => setActiveMenuId(activeMenuId === c.id ? null : c.id)} 
                                        onClose={() => setActiveMenuId(null)} 
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            {filteredCommissions.length === 0 && (
                <div className="text-center py-12 text-gov-grey dark:text-gray-400">
                    <p className="font-semibold">No commission entries found.</p>
                </div>
            )}
            
            {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete"><p>Delete {selectedIds.length} commission(s)?</p></ConfirmationModal>}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this commission entry?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};