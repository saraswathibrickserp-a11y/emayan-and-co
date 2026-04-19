
import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, PlantLog, Plant } from '../../types';
import { formatCurrency, formatDate, formatNumber } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProjectPlantEquipmentProps {
    project: Project;
    appState: GovAppStateHook;
    onAddLog: () => void;
    onEditLog: (log: PlantLog) => void;
    filters: { searchTerm: string; dateFilter: {start: string; end: string}; equipmentFilter: string; };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectPlantEquipmentProps['filters']) => void;
    onSortChange: (sort: ProjectPlantEquipmentProps['sort']) => void;
}

export const ProjectPlantEquipment: React.FC<ProjectPlantEquipmentProps> = ({ project, appState, onAddLog, onEditLog, filters, sort, onFilterChange, onSortChange }) => {
    const { state, deletePlantLogs } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);

    const plantMap = useMemo(() => new Map(state.plant.map(p => [p.id, p])), [state.plant]);

    const projectLogs = useMemo(() => {
        let logs = state.plant_logs.filter(log => {
            if(log.project_id !== project.id) return false;
            if(filters.equipmentFilter !== 'All' && log.plant_id !== filters.equipmentFilter) return false;
            if(filters.dateFilter.start && log.date < filters.dateFilter.start) return false;
            if(filters.dateFilter.end && log.date > filters.dateFilter.end) return false;
            if(filters.searchTerm) {
                const lowerSearch = filters.searchTerm.toLowerCase();
                const plant = plantMap.get(log.plant_id);
                if (!plant?.name.toLowerCase().includes(lowerSearch) && !plant?.code.toLowerCase().includes(lowerSearch)) {
                    return false;
                }
            }
            return true;
        });

        return logs.sort((a,b) => {
            switch(sort.key) {
                case 'total_hours': return sort.order === 'asc' ? a.total_hours - b.total_hours : b.total_hours - a.total_hours;
                case 'total_cost': return sort.order === 'asc' ? a.total_cost - b.total_cost : b.total_cost - a.total_cost;
                default: // date
                    return sort.order === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
        });

    }, [state.plant_logs, project.id, filters, sort, plantMap]);

    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(projectLogs.map(p => p.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deletePlantLogs(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };
    const handleSelectAllAcrossPages = () => {
        setSelectedIds(projectLogs.map(l => l.id));
        setIsAllSelected(true);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deletePlantLogs([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };
    
    const clearFilters = () => {
        onFilterChange({ searchTerm: '', dateFilter: { start: '', end: '' }, equipmentFilter: 'All' });
    };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < projectLogs.length;
    const isAllSelectedHeader = projectLogs.length > 0 && selectedIds.length === projectLogs.length;
    
    const exportColumns: ExportColumn<PlantLog>[] = [
        { header: 'Date', accessor: l => formatDate(l.date) },
        { header: 'Equipment', accessor: l => plantMap.get(l.plant_id)?.name || 'N/A' },
        { header: 'Code', accessor: l => plantMap.get(l.plant_id)?.code || 'N/A' },
        { header: 'Start Reading (hrs)', accessor: l => l.start_reading },
        { header: 'End Reading (hrs)', accessor: l => l.end_reading },
        { header: 'Total Hours', accessor: l => l.total_hours },
        { header: 'Cost/hr (₹)', accessor: l => l.cost_per_hour },
        { header: 'Total Cost (₹)', accessor: l => l.total_cost },
        { header: 'Notes', accessor: l => l.notes || '' },
    ];

    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";
    const controlClasses = "text-sm font-medium bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";

    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Action Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto flex-1">
                    <input type="search" placeholder="Search name/code..." value={filters.searchTerm} onChange={e => onFilterChange({...filters, searchTerm: e.target.value})} className={`${controlClasses} flex-grow md:max-w-xs`} />
                    <select value={filters.equipmentFilter} onChange={e => onFilterChange({...filters, equipmentFilter: e.target.value})} className={controlClasses}>
                        <option value="All">All Equipment</option>
                        {state.plant.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
                    </select>
                    <div className="flex items-center gap-2">
                        <input type="date" value={filters.dateFilter.start} onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, start: e.target.value}})} className={controlClasses} />
                        <span className="text-gray-400">-</span>
                        <input type="date" value={filters.dateFilter.end} onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, end: e.target.value}})} className={controlClasses} />
                    </div>
                    <button onClick={clearFilters} className="text-sm text-gov-grey hover:text-gov-orange underline">Clear</button>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <ExportButton allData={projectLogs} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`PlantLogs_${project.name}`} reportTitle="Plant & Equipment Logs" project={project} />
                    <button onClick={onAddLog} className={primaryButtonClasses}>+ Add Log</button>
                </div>
            </div>

            {/* Bulk Actions */}
            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={projectLogs.length}
                onClearSelection={handleClearSelection}
                onSelectAll={handleSelectAllAcrossPages}
                isAllSelected={isAllSelected}
            >
                <button
                    onClick={() => setIsConfirmDeleteOpen(true)}
                    className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"
                    title="Delete selected items"
                >
                    <TrashIcon />
                    <span className="hidden sm:inline">Delete</span>
                </button>
            </BulkActionsToolbar>

            {/* Table Container */}
            <div className="flex-1 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                     <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">
                        <tr>
                            <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                            <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date <SortIndicator sortKey="date" /></th>
                            <th className="p-4">Equipment</th>
                            <th className="p-4 text-right">Start (hrs)</th>
                            <th className="p-4 text-right">End (hrs)</th>
                            <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('total_hours')}>Total (hrs) <SortIndicator sortKey="total_hours" /></th>
                            <th className="p-4 text-right">Cost/hr (₹)</th>
                            <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('total_cost')}>Total Cost (₹) <SortIndicator sortKey="total_cost" /></th>
                            <th className="p-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {projectLogs.map(log => {
                            const plantItem = plantMap.get(log.plant_id);
                            const menuItems = [
                                { label: 'Edit Log', icon: <EditIcon />, action: () => onEditLog(log) },
                                { type: 'divider' as const },
                                { label: 'Delete Log', icon: <TrashIcon />, action: () => handleDelete(log.id), className: 'text-gov-danger' },
                            ];
                            return (
                                <tr key={log.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(log.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(log.id)} onChange={() => handleSelectOne(log.id)} /></td>
                                    <td className="p-4 whitespace-nowrap text-gray-900 dark:text-white">{formatDate(log.date)}</td>
                                    <td className="p-4 font-medium text-gray-900 dark:text-white">{plantItem?.name || 'N/A'} <span className="text-xs text-gov-grey">({plantItem?.code})</span></td>
                                    <td className="p-4 text-right font-mono text-gray-600 dark:text-gray-400">{formatNumber(log.start_reading, 1)}</td>
                                    <td className="p-4 text-right font-mono text-gray-600 dark:text-gray-400">{formatNumber(log.end_reading, 1)}</td>
                                    <td className="p-4 text-right font-mono font-bold text-gray-800 dark:text-white">{formatNumber(log.total_hours, 1)}</td>
                                    <td className="p-4 text-right font-mono text-gray-600 dark:text-gray-400">{formatCurrency(log.cost_per_hour)}</td>
                                    <td className="p-4 text-right font-mono font-semibold text-gray-900 dark:text-white">{formatCurrency(log.total_cost)}</td>
                                    <td className="p-4 text-center">
                                        <ActionsMenu items={menuItems} isOpen={activeMenuId === log.id} onToggle={() => setActiveMenuId(activeMenuId === log.id ? null : log.id)} onClose={() => setActiveMenuId(null)} />
                                    </td>
                                </tr>
                            )
                        })}
                        {projectLogs.length === 0 && (
                            <tr>
                                <td colSpan={9} className="text-center py-12 text-gov-grey dark:text-gray-400">
                                    <p className="font-semibold">No equipment logs found.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                </div>
            </div>

            {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete"><p>Delete {selectedIds.length} log(s)?</p></ConfirmationModal>}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this equipment log?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};
