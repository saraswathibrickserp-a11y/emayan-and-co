import React, { useMemo, useState, useEffect } from 'react';
import { Project, GovAppStateHook, Ledger, MasterExpenseItem } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { ActionsMenu } from '../../components/ActionsMenu';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { toast } from '../utils/toast';
import { Checkbox } from '../../components/Checkbox';
import { BulkActionsToolbar } from '../../components/BulkActionsToolbar';
import { ExportButton, ExportColumn } from './ExportButton';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface LedgerListViewProps {
    project: Project;
    appState: GovAppStateHook;
    items: MasterExpenseItem[]; 
    onEditLedger: (ledger: Ledger) => void;
    filters: any;
    sort: any;
    onFilterChange: (filters: any) => void;
    onSortChange: (sort: any) => void;
    onEditItem?: (item: MasterExpenseItem) => void;
}

export const LedgerListView: React.FC<LedgerListViewProps> = ({ 
    project, 
    appState, 
    items: filteredItems,
    filters, 
    sort, 
    onFilterChange, 
    onSortChange,
    onEditItem 
}) => {
    const { state, updateLedger, deleteMaterialPurchases, deletePlantLogs, deletePlantExpenses, deleteVehicleLogs, deleteOtherExpenses, deleteCommissions } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [confirmDeleteItem, setConfirmDeleteItem] = useState<MasterExpenseItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
    const [isConfirmBulkDeleteOpen, setIsConfirmBulkDeleteOpen] = useState(false);

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredItems.map(i => i.id));
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectRow = (id: string, e: React.MouseEvent | React.ChangeEvent) => {
        e.stopPropagation();
        let newSelected = [...selectedIds];
        if ((e as React.MouseEvent).shiftKey && lastSelectedId) {
            const lastIndex = filteredItems.findIndex(i => i.id === lastSelectedId);
            const currentIndex = filteredItems.findIndex(i => i.id === id);
            if (lastIndex >= 0 && currentIndex >= 0) {
                const start = Math.min(lastIndex, currentIndex);
                const end = Math.max(lastIndex, currentIndex);
                const rangeIds = filteredItems.slice(start, end + 1).map(i => i.id);
                rangeIds.forEach(rid => { if (!newSelected.includes(rid)) newSelected.push(rid); });
                setSelectedIds(newSelected);
                return;
            }
        }
        if (newSelected.includes(id)) { newSelected = newSelected.filter(i => i !== id); } 
        else { newSelected.push(id); setLastSelectedId(id); }
        setSelectedIds(newSelected);
    };

    const handleClearSelection = () => { setSelectedIds([]); setLastSelectedId(null); };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') handleClearSelection();
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
                const tag = (e.target as HTMLElement).tagName;
                if (tag !== 'INPUT' && tag !== 'TEXTAREA') { e.preventDefault(); setSelectedIds(filteredItems.map(i => i.id)); }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [filteredItems]);

    const executeBulkDelete = async () => {
        setIsDeleting(true);
        try {
            const selectedItems = filteredItems.filter(i => selectedIds.includes(i.id));
            const groups: Record<string, string[]> = { 'Material': [], 'Plant': [], 'Plant Expense': [], 'Vehicle': [], 'Other': [], 'Commission': [] };
            const ledgerGroups = new Map<string, string[]>();

            selectedItems.forEach(item => {
                if (item.source === 'Site Ledger') {
                    const parent = item.originalRef as Ledger;
                    if (parent) {
                        const current = ledgerGroups.get(parent.id) || [];
                        current.push(item.id);
                        ledgerGroups.set(parent.id, current);
                    }
                } else { if (groups[item.source]) groups[item.source].push(item.id); }
            });

            if (groups['Material'].length) deleteMaterialPurchases(groups['Material']);
            if (groups['Vehicle'].length) deleteVehicleLogs(groups['Vehicle']);
            if (groups['Other'].length) deleteOtherExpenses(groups['Other']);
            if (groups['Commission'].length) deleteCommissions(groups['Commission']);
            
            const plantLogIds: string[] = [];
            const plantExpenseIds: string[] = [];
            selectedItems.filter(i => i.source === 'Plant' || i.source === 'Plant Expense').forEach(i => {
                if ('start_reading' in i.originalRef) plantLogIds.push(i.id);
                else plantExpenseIds.push(i.id);
            });
            if (plantLogIds.length) deletePlantLogs(plantLogIds);
            if (plantExpenseIds.length) deletePlantExpenses(plantExpenseIds);

            for (const [ledgerId, expenseIdsToDelete] of ledgerGroups.entries()) {
                const parent = state.ledgers.find(l => l.id === ledgerId);
                if (parent) {
                    const allLedgerExpenses = state.ledger_expenses.filter(e => e.ledger_id === ledgerId);
                    const remainingExpenses = allLedgerExpenses.filter(e => !expenseIdsToDelete.includes(e.id));
                    await updateLedger(parent, remainingExpenses);
                }
            }
            toast(`Deleted ${selectedIds.length} items successfully`, 'success');
            handleClearSelection();
        } catch (e) { toast('Failed to delete selected items', 'error'); } finally { setIsDeleting(false); setIsConfirmBulkDeleteOpen(false); }
    };

    const handleSort = (key: string) => { onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' }); };

    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    const handleDeleteClick = (item: MasterExpenseItem) => { setConfirmDeleteItem(item); setActiveMenuId(null); };

    const executeSingleDelete = async () => {
        if (!confirmDeleteItem) return;
        setIsDeleting(true);
        try {
            const item = confirmDeleteItem;
            switch (item.source) {
                case 'Site Ledger':
                    const parent = item.originalRef as Ledger;
                    const allLedgerExpenses = state.ledger_expenses.filter(e => e.ledger_id === parent.id);
                    const remainingExpenses = allLedgerExpenses.filter(e => e.id !== item.id);
                    await updateLedger(parent, remainingExpenses);
                    break;
                case 'Material': deleteMaterialPurchases([item.id]); break;
                case 'Plant':
                case 'Plant Expense':
                    if ('start_reading' in item.originalRef) deletePlantLogs([item.id]);
                    else deletePlantExpenses([item.id]);
                    break;
                case 'Vehicle': deleteVehicleLogs([item.id]); break;
                case 'Other': deleteOtherExpenses([item.id]); break;
                case 'Commission': deleteCommissions([item.id]); break;
            }
            toast('Expense deleted successfully', 'success');
        } catch (e) { toast('Failed to delete item', 'error'); } finally { setIsDeleting(false); setConfirmDeleteItem(null); }
    };

    const getSourceBadgeColor = (source: string) => {
        switch (source) {
            case 'Site Ledger': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case 'Material': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
            case 'Plant': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
            case 'Vehicle': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
            case 'Other': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
            case 'Commission': return 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const exportColumns: ExportColumn<MasterExpenseItem>[] = [
        { header: 'Date', accessor: i => formatDate(i.date) },
        { header: 'Category', accessor: i => i.category },
        { header: 'Particular', accessor: i => i.title },
        { header: 'Amount (Rs)', accessor: i => Number(i.amount) || 0 },
        { header: 'Supervisor', accessor: i => i.supervisor || 'N/A' },
        { header: 'Source', accessor: i => i.source },
    ];

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredItems.length;
    const isAllSelectedHeader = filteredItems.length > 0 && selectedIds.length === filteredItems.length;

    return (
        <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col flex-1 relative">
            
            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={filteredItems.length}
                onClearSelection={handleClearSelection}
                onSelectAll={() => setSelectedIds(filteredItems.map(i => i.id))}
                isAllSelected={selectedIds.length === filteredItems.length}
            >
                <ExportButton allData={filteredItems} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`Expenses_${project.name}`} reportTitle="Expenses Export" project={project} />
                <button onClick={() => setIsConfirmBulkDeleteOpen(true)} className="p-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all"><TrashIcon /></button>
            </BulkActionsToolbar>

            {/* Desktop View: Professional Table */}
            <div className="hidden md:block overflow-auto flex-1">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">
                        <tr>
                            <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                            <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date <SortIndicator sortKey="date" /></th>
                            <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('source')}>Source <SortIndicator sortKey="source" /></th>
                            <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('category')}>Category <SortIndicator sortKey="category" /></th>
                            <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('title')}>Particulars <SortIndicator sortKey="title" /></th>
                            <th className="p-4">Entity / Supervisor</th>
                            <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('amount')}>Amount (₹) <SortIndicator sortKey="amount" /></th>
                            <th className="p-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredItems.map(item => {
                            const isSelected = selectedIds.includes(item.id);
                            const menuItems = [
                                { label: 'Edit', icon: <EditIcon />, action: () => onEditItem && onEditItem(item) },
                                { label: 'Delete', icon: <TrashIcon />, action: () => handleDeleteClick(item), className: 'text-gov-danger' },
                            ];
                            return (
                                <tr key={item.id} onClick={(e) => handleSelectRow(item.id, e)} className={`cursor-pointer transition-colors ${isSelected ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : 'even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30'}`}>
                                    <td className="p-4" onClick={(e) => e.stopPropagation()}><Checkbox checked={isSelected} onChange={(e) => handleSelectRow(item.id, e)} /></td>
                                    <td className="p-4 font-medium">{formatDate(item.date)}</td>
                                    <td className="p-4"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getSourceBadgeColor(item.source)}`}>{item.source}</span></td>
                                    <td className="p-4 text-gray-600 dark:text-gray-400">{item.category}</td>
                                    <td className="p-4 font-medium">{item.title}</td>
                                    <td className="p-4 text-gray-500 text-xs">{item.supervisor || '-'}</td>
                                    <td className="p-4 text-right font-mono font-bold text-gray-900 dark:text-white">{formatCurrency(item.amount)}</td>
                                    <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}><ActionsMenu items={menuItems} isOpen={activeMenuId === item.id} onToggle={() => setActiveMenuId(activeMenuId === item.id ? null : item.id)} onClose={() => setActiveMenuId(null)} /></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile View: High-Contrast Card List */}
            <div className="md:hidden flex-1 overflow-y-auto p-4 space-y-4">
                {filteredItems.map(item => {
                    const isSelected = selectedIds.includes(item.id);
                    return (
                        <div 
                            key={item.id} 
                            onClick={(e) => handleSelectRow(item.id, e)}
                            className={`p-4 rounded-3xl border transition-all duration-200 active:scale-[0.98] ${isSelected ? 'border-gov-orange bg-gov-orange/5 ring-1 ring-gov-orange shadow-lg' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'}`}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <Checkbox checked={isSelected} onChange={(e) => handleSelectRow(item.id, e)} className="w-6 h-6" />
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${getSourceBadgeColor(item.source)}`}>
                                        {item.source}
                                    </span>
                                </div>
                                <span className="text-xs font-black text-gray-400 font-mono tracking-tighter">{formatDate(item.date)}</span>
                            </div>
                            
                            <h4 className="font-bold text-gray-900 dark:text-white text-lg leading-tight mb-1">{item.title}</h4>
                            <div className="flex justify-between items-center mb-4">
                                <p className="text-sm text-gray-500 font-medium">{item.category}</p>
                                {item.supervisor && <p className="text-[10px] font-bold text-gov-grey uppercase tracking-widest bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-lg">{item.supervisor}</p>}
                            </div>
                            
                            <div className="flex justify-between items-end pt-3 border-t border-gray-100 dark:border-gray-800">
                                <div className="text-2xl font-black font-mono text-gov-black dark:text-white">
                                    {formatCurrency(item.amount)}
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <ActionsMenu 
                                        items={[
                                            { label: 'Edit', icon: <EditIcon />, action: () => onEditItem && onEditItem(item) },
                                            { label: 'Delete', icon: <TrashIcon />, action: () => handleDeleteClick(item), className: 'text-gov-danger' },
                                        ]} 
                                        isOpen={activeMenuId === item.id} 
                                        onToggle={() => setActiveMenuId(activeMenuId === item.id ? null : item.id)} 
                                        onClose={() => setActiveMenuId(null)} 
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {filteredItems.length === 0 && (
                <div className="text-center py-16 text-gov-grey opacity-50">
                    <p className="text-lg font-bold">No expenses found</p>
                    <p className="text-sm">Try adjusting your filters.</p>
                </div>
            )}

            {confirmDeleteItem && (
                <ConfirmationModal 
                    isOpen={!!confirmDeleteItem} 
                    onClose={() => setConfirmDeleteItem(null)} 
                    onConfirm={executeSingleDelete} 
                    title="Delete Entry" 
                    variant="destructive" 
                    confirmText="Delete"
                    isConfirming={isDeleting}
                >
                    <p className="mb-4">Permanently delete this <strong>{confirmDeleteItem.source}</strong> expense?</p>
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-2xl text-sm space-y-1">
                        <p className="font-bold text-red-900 dark:text-red-300">{confirmDeleteItem.title}</p>
                        <p className="font-mono text-red-600 dark:text-red-400">{formatCurrency(confirmDeleteItem.amount)}</p>
                    </div>
                </ConfirmationModal>
            )}

            {isConfirmBulkDeleteOpen && (
                <ConfirmationModal 
                    isOpen={isConfirmBulkDeleteOpen} 
                    onClose={() => setIsConfirmBulkDeleteOpen(false)} 
                    onConfirm={executeBulkDelete} 
                    title="Bulk Delete" 
                    variant="destructive" 
                    confirmText={`Delete ${selectedIds.length} Items`}
                    isConfirming={isDeleting}
                >
                    <p>Delete the <strong>{selectedIds.length} selected expenses</strong>?</p>
                    <p className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-2xl text-sm font-bold border border-red-200 dark:border-red-900/50">
                        Warning: This action cannot be reversed.
                    </p>
                </ConfirmationModal>
            )}
        </div>
    );
};