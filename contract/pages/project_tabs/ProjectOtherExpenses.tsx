import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, OtherExpense } from '../../types';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProjectOtherExpensesProps {
    project: Project;
    appState: GovAppStateHook;
    onAddExpense: () => void;
    onEditExpense: (expense: OtherExpense) => void;
    filters: { searchTerm: string; dateFilter: {start: string; end: string}; amountFilter: {min: string; max: string}; };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectOtherExpensesProps['filters']) => void;
    onSortChange: (sort: ProjectOtherExpensesProps['sort']) => void;
}

export const ProjectOtherExpenses: React.FC<ProjectOtherExpensesProps> = ({ project, appState, onAddExpense, onEditExpense, filters, sort, onFilterChange, onSortChange }) => {
    const { state, deleteOtherExpenses } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);

    const vendorMap = useMemo(() => new Map(state.vendors.map(v => [v.id, v.vendor_name])), [state.vendors]);

    const projectExpenses = useMemo(() => {
        let expenses = state.other_expenses.filter(e => {
            if(e.project_id !== project.id) return false;
            if(filters.dateFilter.start && e.date < filters.dateFilter.start) return false;
            if(filters.dateFilter.end && e.date > filters.dateFilter.end) return false;
            if(filters.amountFilter.min && e.amount < parseFloat(filters.amountFilter.min)) return false;
            if(filters.amountFilter.max && e.amount > parseFloat(filters.amountFilter.max)) return false;
            if(filters.searchTerm && !e.particulars.toLowerCase().includes(filters.searchTerm.toLowerCase())) return false;
            return true;
        });
        
        return expenses.sort((a, b) => {
            switch(sort.key) {
                case 'amount': return sort.order === 'asc' ? a.amount - b.amount : b.amount - a.amount;
                default: // date
                    return sort.order === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
        });
    }, [state.other_expenses, project.id, filters, sort]);
    
    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(projectExpenses.map(p => p.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deleteOtherExpenses(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectAllAcrossPages = () => {
        setSelectedIds(projectExpenses.map(e => e.id));
        setIsAllSelected(true);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteOtherExpenses([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const clearFilters = () => {
        onFilterChange({ searchTerm: '', dateFilter: {start: '', end: ''}, amountFilter: {min: '', max: ''} });
    };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < projectExpenses.length;
    const isAllSelectedHeader = projectExpenses.length > 0 && selectedIds.length === projectExpenses.length;

    const exportColumns: ExportColumn<OtherExpense>[] = [
        { header: 'Date', accessor: e => formatDate(e.date) },
        { header: 'Particulars', accessor: e => e.particulars },
        { header: 'Vendor', accessor: e => vendorMap.get(e.vendor_id || '') || 'N/A' },
        { header: 'Amount (₹)', accessor: e => e.amount },
        { header: 'Notes', accessor: e => e.notes || '' },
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
                    <input type="search" placeholder="Search particulars..." value={filters.searchTerm} onChange={e => onFilterChange({...filters, searchTerm: e.target.value})} className={`${controlClasses} flex-grow md:max-w-xs h-[44px]`} />
                    <div className="flex items-center gap-2 w-full md:w-auto">
                        <input type="date" value={filters.dateFilter.start} onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, start: e.target.value}})} className={`${controlClasses} h-[44px] flex-1`} />
                        <button onClick={clearFilters} className="text-sm text-gov-grey hover:text-gov-orange underline px-2">Clear</button>
                    </div>
                </div>
                
                <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
                    <ExportButton allData={projectExpenses} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`OtherExpenses_${project.name}`} reportTitle="Other Expenses" project={project} />
                    <button onClick={onAddExpense} className={primaryButtonClasses + " h-[44px]"}>+ New Expense</button>
                </div>
            </div>

            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={projectExpenses.length}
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
                                <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date <SortIndicator sortKey="date" /></th>
                                <th className="p-4">Particulars</th>
                                <th className="p-4">Vendor</th>
                                <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('amount')}>Amount (₹) <SortIndicator sortKey="amount" /></th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {projectExpenses.map(expense => {
                                const menuItems = [
                                    { label: 'Edit Expense', icon: <EditIcon />, action: () => onEditExpense(expense) },
                                    { type: 'divider' as const },
                                    { label: 'Delete Expense', icon: <TrashIcon />, action: () => handleDelete(expense.id), className: 'text-gov-danger' },
                                ];
                                return (
                                    <tr key={expense.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(expense.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                        <td className="p-4"><Checkbox checked={selectedIds.includes(expense.id)} onChange={() => handleSelectOne(expense.id)} /></td>
                                        <td className="p-4 whitespace-nowrap text-gray-900 dark:text-white">{formatDate(expense.date)}</td>
                                        <td className="p-4 font-medium text-gray-900 dark:text-white">{expense.particulars}</td>
                                        <td className="p-4 text-gray-600 dark:text-gray-400">{vendorMap.get(expense.vendor_id || '') || 'N/A'}</td>
                                        <td className="p-4 text-right font-mono font-semibold text-gray-900 dark:text-white">{formatCurrency(expense.amount)}</td>
                                        <td className="p-4 text-center">
                                            <ActionsMenu items={menuItems} isOpen={activeMenuId === expense.id} onToggle={() => setActiveMenuId(activeMenuId === expense.id ? null : expense.id)} onClose={() => setActiveMenuId(null)} />
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden flex-1 overflow-y-auto space-y-4">
                {projectExpenses.map(expense => {
                    const isSelected = selectedIds.includes(expense.id);
                    return (
                        <div 
                            key={expense.id} 
                            onClick={() => handleSelectOne(expense.id)}
                            className={`p-4 rounded-2xl border transition-all ${isSelected ? 'border-gov-orange bg-gov-orange/5 ring-1 ring-gov-orange' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-card'}`}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <Checkbox checked={isSelected} onChange={() => handleSelectOne(expense.id)} />
                                    </div>
                                    <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 px-2 py-0.5 rounded">Other</span>
                                </div>
                                <span className="text-xs font-bold font-mono text-gray-500">{formatDate(expense.date)}</span>
                            </div>
                            
                            <h4 className="font-bold text-gray-900 dark:text-white text-lg leading-tight mb-1">{expense.particulars}</h4>
                            <p className="text-sm text-gray-500 mb-4">{vendorMap.get(expense.vendor_id || '') || 'No Vendor'}</p>
                            
                            <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-800 pt-3">
                                <div className="text-2xl font-black font-mono text-gov-black dark:text-white">
                                    {formatCurrency(expense.amount)}
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <ActionsMenu 
                                        items={[
                                            { label: 'Edit', icon: <EditIcon />, action: () => onEditExpense(expense) },
                                            { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(expense.id), className: 'text-gov-danger' },
                                        ]} 
                                        isOpen={activeMenuId === expense.id} 
                                        onToggle={() => setActiveMenuId(activeMenuId === expense.id ? null : expense.id)} 
                                        onClose={() => setActiveMenuId(null)} 
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {projectExpenses.length === 0 && (
                <div className="text-center py-12 text-gov-grey dark:text-gray-400">
                    <p className="font-semibold">No expenses found.</p>
                </div>
            )}

            {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete"><p>Delete {selectedIds.length} expense(s)?</p></ConfirmationModal>}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this expense record?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};