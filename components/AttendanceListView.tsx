import React, { useMemo } from 'react';
import { Card } from './Card';
import { AppStateHook, AttendanceRecord, AttendanceStatus, ATTENDANCE_STATUSES } from '../types';
import { formatDate } from '../utils/formatters';
import { Checkbox } from './Checkbox';
import { BulkActionsToolbar } from './BulkActionsToolbar';
import { ExportDropdown } from './ExportDropdown';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;

const SortIndicator: React.FC<{ sortKey: string; currentSort: { key: string; order: string } }> = ({ sortKey, currentSort }) => {
    if (currentSort.key !== sortKey) return null;
    return <span>{currentSort.order === 'asc' ? ' ▲' : ' ▼'}</span>;
};

interface AttendanceListViewProps {
    appState: AppStateHook;
    records: AttendanceRecord[];
    searchTerm: string;
    onSearchTermChange: (term: string) => void;
    statusFilter: AttendanceStatus | 'All';
    onStatusFilterChange: (status: AttendanceStatus | 'All') => void;
    startDate: string;
    onStartDateChange: (date: string) => void;
    endDate: string;
    onEndDateChange: (date: string) => void;
    sort: { key: string; order: 'asc' | 'desc' };
    onSort: (key: string) => void;
    onAddNew: () => void;
    onEdit: (record: AttendanceRecord) => void;
    onViewDetail: (record: AttendanceRecord) => void; // New prop for detail view
    
    // Bulk select props
    selectedIds: string[];
    onSelectOne: (id: string) => void;
    onSelectAllOnPage: (e: React.ChangeEvent<HTMLInputElement>) => void;
    isIndeterminate: boolean;
    isHeaderChecked: boolean;
    isAllSelected: boolean;
    totalCount: number;
    onClearSelection: () => void;
    onSelectAllAcrossPages: () => void;
    isProcessing: boolean;
    onBulkDelete: () => void;
    onBulkExport: (format: 'pdf' | 'xlsx' | 'csv', onlySelected: boolean) => void;
}

export const AttendanceListView: React.FC<AttendanceListViewProps> = ({
    appState,
    records,
    searchTerm, onSearchTermChange,
    statusFilter, onStatusFilterChange,
    startDate, onStartDateChange,
    endDate, onEndDateChange,
    sort, onSort,
    onAddNew, onEdit, onViewDetail,
    selectedIds,
    onSelectOne,
    onSelectAllOnPage,
    isIndeterminate,
    isHeaderChecked,
    isAllSelected,
    totalCount,
    onClearSelection,
    onSelectAllAcrossPages,
    isProcessing,
    onBulkDelete,
    onBulkExport,
}) => {
    const { state } = appState;
    const workerMap = useMemo(() => new Map(state.workers.map(w => [w.id, w.name])), [state.workers]);

    const primaryButtonClasses = "bg-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors text-sm shadow-md h-10 min-w-[120px]";
    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 h-10 dark:text-dark-text-primary";
    const controlButtonClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 text-text-secondary dark:text-dark-text-secondary hover:border-gray-400 dark:hover:border-gray-500 transition h-10";

    return (
        <Card title="Attendance Records" contentClassName="p-0"
            actions={<button onClick={onAddNew} className={primaryButtonClasses}>+ Add Record</button>}
        >
            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={totalCount}
                onClearSelection={onClearSelection}
                onSelectAll={onSelectAllAcrossPages}
                isAllSelected={isAllSelected}
                isProcessing={isProcessing}
            >
                <ExportDropdown 
                    onExportExcel={() => onBulkExport('xlsx', true)}
                    onExportCSV={() => onBulkExport('csv', true)}
                    onExportPDF={() => onBulkExport('pdf', true)}
                />
                <button
                    onClick={onBulkDelete}
                    className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all h-10"
                    title="Delete selected records"
                >
                    <TrashIcon />
                    <span className="hidden sm:inline">Delete</span>
                </button>
            </BulkActionsToolbar>

            <div className="p-4 border-b border-border dark:border-dark-border space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input type="search" placeholder="Search by worker name..." value={searchTerm} onChange={e => onSearchTermChange(e.target.value)} className={inputClasses} />
                    <select value={statusFilter} onChange={e => onStatusFilterChange(e.target.value as any)} className={controlButtonClasses}>
                        <option value="All">All Statuses</option>
                        {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select value={`${sort.key}-${sort.order}`} onChange={e => { const [key, order] = e.target.value.split('-'); onSort(key); }} className={controlButtonClasses}>
                        <option value="date-desc">Sort by Date (Newest)</option>
                        <option value="date-asc">Sort by Date (Oldest)</option>
                        <option value="worker-asc">Sort by Worker (A-Z)</option>
                        <option value="worker-desc">Sort by Worker (Z-A)</option>
                        <option value="status-asc">Sort by Status (A-Z)</option>
                        <option value="status-desc">Sort by Status (Z-A)</option>
                    </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label className="text-xs font-medium text-text-secondary dark:text-dark-text-secondary">From Date</label>
                        <input type="date" value={startDate} onChange={e => onStartDateChange(e.target.value)} className={inputClasses}/>
                    </div>
                    <div>
                        <label className="text-xs font-medium text-text-secondary dark:text-dark-text-secondary">To Date</label>
                        <input type="date" value={endDate} onChange={e => onEndDateChange(e.target.value)} className={inputClasses}/>
                    </div>
                    <button onClick={() => { onStartDateChange(''); onEndDateChange(''); }} className={`${controlButtonClasses} w-full`}>
                        Clear Dates
                    </button>
                </div>
            </div>
            <div className="overflow-x-auto max-h-[60vh] max-w-full">
                <table className="w-full text-sm text-left min-w-[600px]">
                    <thead className="text-[10px] text-text-secondary dark:text-dark-text-secondary uppercase bg-row-alt dark:bg-dark-row-alt sticky top-0 z-20 shadow-sm font-black tracking-widest">
                        <tr>
                            <th scope="col" className="p-4 w-4 bg-inherit">
                                <Checkbox
                                    indeterminate={isIndeterminate}
                                    checked={isHeaderChecked}
                                    onChange={onSelectAllOnPage}
                                    aria-label="Select all items on this page"
                                />
                            </th>
                            <th className="p-4 cursor-pointer bg-inherit" onClick={() => onSort('date')}>Date <SortIndicator sortKey="date" currentSort={sort}/></th>
                            <th className="p-4 cursor-pointer bg-inherit" onClick={() => onSort('worker')}>Worker <SortIndicator sortKey="worker" currentSort={sort}/></th>
                            <th className="p-4 cursor-pointer bg-inherit" onClick={() => onSort('status')}>Status <SortIndicator sortKey="status" currentSort={sort}/></th>
                            <th className="p-4 bg-inherit">Notes</th>
                            <th className="p-4 text-center bg-inherit">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border dark:divide-dark-border">
                        {records.map(record => (
                            <tr 
                                key={record.id}
                                onClick={() => onViewDetail(record)}
                                className={`transition-colors duration-200 cursor-pointer ${selectedIds.includes(record.id) ? 'bg-primary/5 dark:bg-dark-primary/10' : 'hover:bg-primary/5 dark:hover:bg-dark-primary/5'}`}
                            >
                                <td className="p-4" onClick={e => e.stopPropagation()}>
                                    <Checkbox
                                        checked={selectedIds.includes(record.id)}
                                        onChange={() => onSelectOne(record.id)}
                                        aria-label={`Select record for ${workerMap.get(record.workerId)} on ${record.date}`}
                                    />
                                </td>
                                <td className="p-4 text-text-secondary dark:text-dark-text-secondary font-medium">{formatDate(record.date)}</td>
                                <td className="p-4 font-bold text-text-primary dark:text-dark-text-primary">{workerMap.get(record.workerId) || 'Unknown'}</td>
                                <td className="p-4">
                                    <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-dark-border text-[10px] uppercase font-black tracking-widest text-text-secondary">{record.status}</span>
                                </td>
                                <td className="p-4 text-text-secondary dark:text-dark-text-secondary truncate max-w-[150px]">{record.notes}</td>
                                <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                                    <button onClick={() => onEdit(record)} className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-dark-border text-text-secondary dark:text-dark-text-secondary transition-colors" title="Edit Record"><EditIcon/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {records.length === 0 && <div className="text-center py-12 text-text-secondary dark:text-dark-text-secondary">No records found.</div>}
            </div>
        </Card>
    );
};