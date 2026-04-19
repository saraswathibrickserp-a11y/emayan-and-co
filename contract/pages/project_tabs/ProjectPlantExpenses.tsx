
import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, PlantExpense } from '../../types';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { PlantExpenseModal } from '../../components/PlantExpenseModal';

import { ActionsMenu } from '../../../components/ActionsMenu';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProjectPlantExpensesProps {
    project: Project;
    appState: GovAppStateHook;
    onAddExpense: () => void;
    onEditExpense: (expense: PlantExpense) => void;
}

export const ProjectPlantExpenses: React.FC<ProjectPlantExpensesProps> = ({ project, appState, onAddExpense, onEditExpense }) => {
    const { state, deletePlantExpenses } = appState;
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState({ start: '', end: '' });
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });

    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

    const projectExpenses = useMemo(() => {
        let expenses = state.plant_expenses.filter(e => {
            if (e.project_id !== project.id) return false;
            if (dateFilter.start && e.date < dateFilter.start) return false;
            if (dateFilter.end && e.date > dateFilter.end) return false;
            if (searchTerm) {
                const lower = searchTerm.toLowerCase();
                if (!e.particulars.toLowerCase().includes(lower) && !e.details?.toLowerCase().includes(lower)) return false;
            }
            return true;
        });

        return expenses.sort((a, b) => {
            let valA, valB;
            switch (sort.key) {
                case 'amount':
                    return sort.order === 'asc' ? a.amount - b.amount : b.amount - a.amount;
                case 'particulars':
                    return sort.order === 'asc' 
                        ? (a.particulars || '').localeCompare(b.particulars || '') 
                        : (b.particulars || '').localeCompare(a.particulars || '');
                default: // date
                    return sort.order === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
        });
    }, [state.plant_expenses, project.id, searchTerm, dateFilter, sort]);

    const handleSort = (key: string) => {
        setSort(prev => ({ key, order: prev.key === key && prev.order === 'desc' ? 'asc' : 'desc' }));
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(projectExpenses.map(p => p.id));
            setIsAllSelected(false);
        } else {
            setSelectedIds([]);
            setIsAllSelected(false);
        }
    };

    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deletePlantExpenses(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    const handleClearSelection = () => { setSelectedIds([]); setIsAllSelected(false); };
    const handleSelectAllAcrossPages = () => { setSelectedIds(projectExpenses.map(e => e.id)); setIsAllSelected(true); };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < projectExpenses.length;
    const isHeaderChecked = projectExpenses.length > 0 && selectedIds.length === projectExpenses.length;

    const exportColumns: ExportColumn<PlantExpense>[] = [
        { header: 'Date', accessor: e => formatDate(e.date) },
        { header: 'Particulars', accessor: e => e.particulars },
        { header: 'Amount (₹)', accessor: e => e.amount },
        { header: 'Details', accessor: e => e.details || '' },
    ];

    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    const inputClasses = "text-sm font-medium bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";
    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto flex-1">
                    <input 
                        type="search" 
                        placeholder="Search particulars..." 
                        value={searchTerm} 
                        onChange={e => setSearchTerm(e.target.value)} 
                        className={`${inputClasses} flex-grow md:max-w-xs`} 
                    />
                    <div className="flex items-center gap-2">
                        <input type="date" value={dateFilter.start} onChange={e => setDateFilter(prev => ({ ...prev, start: e.target.value }))} className={inputClasses} />
                        <span className="text-gray-400">-</span>
                        <input type="date" value={dateFilter.end} onChange={e => setDateFilter(prev => ({ ...prev, end: e.target.value }))} className={inputClasses} />
                    </div>
                    <button onClick={() => { setSearchTerm(''); setDateFilter({ start: '', end: '' }); }} className="text-sm text-gov-grey hover:text-gov-orange underline">Clear</button>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <ExportButton allData={projectExpenses} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`PlantExpenses_${project.name}`} reportTitle="Plant Expenses" project={project} />
                    <button onClick={onAddExpense} className={primaryButtonClasses}>+ Add Plant Expense</button>
                </div>
            </div>

            <BulkActionsToolbar selectedCount={selectedIds.length} totalCount={projectExpenses.length} onClearSelection={handleClearSelection} onSelectAll={handleSelectAllAcrossPages} isAllSelected={isAllSelected}>
                <button onClick={() => setIsConfirmDeleteOpen(true)} className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"><TrashIcon /><span className="hidden sm:inline">Delete</span></button>
            </BulkActionsToolbar>

            {/* Table */}
            <div className="flex-1 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isHeaderChecked} onChange={handleSelectAll} /></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date <SortIndicator sortKey="date" /></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('particulars')}>Particulars <SortIndicator sortKey="particulars" /></th>
                                <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('amount')}>Amount (₹) <SortIndicator sortKey="amount" /></th>
                                <th className="p-4">Details</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {projectExpenses.map(e => (
                                <tr key={e.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(e.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(e.id)} onChange={() => handleSelectOne(e.id)} /></td>
                                    <td className="p-4 whitespace-nowrap text-gray-900 dark:text-white">{formatDate(e.date)}</td>
                                    <td className="p-4 font-medium text-gray-900 dark:text-white">{e.particulars}</td>
                                    <td className="p-4 text-right font-mono font-semibold text-gray-900 dark:text-white">{formatCurrency(e.amount)}</td>
                                    <td className="p-4 text-gov-grey dark:text-gray-400 text-xs max-w-xs truncate">{e.details || '-'}</td>
                                    <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                                        <ActionsMenu 
                                            items={[
                                                { label: 'Edit', icon: <EditIcon />, action: () => onEditExpense(e) },
                                                { label: 'Delete', icon: <TrashIcon />, action: () => { setSelectedIds([e.id]); setIsConfirmDeleteOpen(true); }, className: 'text-gov-danger' },
                                            ]} 
                                            isOpen={activeMenuId === e.id} 
                                            onToggle={() => setActiveMenuId(activeMenuId === e.id ? null : e.id)} 
                                            onClose={() => setActiveMenuId(null)} 
                                        />
                                    </td>
                                </tr>
                            ))}
                            {projectExpenses.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="text-center py-12 text-gov-grey dark:text-gray-400">
                                        <p className="font-semibold">No plant expenses found.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                <p>Delete {selectedIds.length} expense(s)?</p>
            </ConfirmationModal>}
        </div>
    );
};
