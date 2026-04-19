import React, { useState, useMemo } from 'react';
import { Card } from '../components/Card';
import { AppStateHook, Expense, ExpenseCategory } from '../types';
import { formatCurrency, formatDate, formatNumber, getTodayDateString } from '../utils/formatters';
import { ExpenseModal } from '../components/ExpenseModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { Checkbox } from '../components/Checkbox';
import { BulkActionsToolbar } from '../components/BulkActionsToolbar';
import { ActionsMenu } from '../components/ActionsMenu';
import { ExportDropdown } from '../components/ExportDropdown';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateCompanyHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { EXPENSE_CATEGORIES } from '../constants';
import { Spinner } from '../components/Spinner';

const EditIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;

const PeriodKPICard: React.FC<{ title: string; value: string; colorClass?: string; icon?: React.ReactNode }> = ({ title, value, colorClass = "text-gray-900 dark:text-dark-text-primary", icon }) => (
    <div className="p-6 bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-2">
            <h3 className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-widest">{title}</h3>
            {icon && <div className="p-2 bg-gray-50 dark:bg-dark-background rounded-lg text-gray-400 group-hover:text-primary transition-colors">{icon}</div>}
        </div>
        <p className={`text-2xl font-bold font-mono tracking-tight ${colorClass}`}>{value}</p>
    </div>
);

interface ExpensesListViewProps {
    appState: AppStateHook;
}

export const ExpensesListView: React.FC<ExpensesListViewProps> = ({ appState }) => {
    const { state, deleteExpenses } = appState;
    
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isConfirmBulkDeleteOpen, setIsConfirmBulkDeleteOpen] = useState(false);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string | 'All'>('All');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });

    const filteredAndSortedExpenses = useMemo(() => {
        if (!state) return [];
        let items = state.expenses.filter(e => {
            const searchLower = searchTerm.toLowerCase();
            const searchMatch = !searchTerm || e.title.toLowerCase().includes(searchLower) || (e.notes && e.notes.toLowerCase().includes(searchLower));
            const categoryMatch = categoryFilter === 'All' || e.category === categoryFilter;
            const dateMatch = (!startDate || e.date >= startDate) && (!endDate || e.date <= endDate);
            return searchMatch && categoryMatch && dateMatch;
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'amount':
                    valA = a.amount;
                    valB = b.amount;
                    break;
                case 'title':
                    return sort.order === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title);
                default: // date
                    valA = new Date(a.date).getTime();
                    valB = new Date(b.date).getTime();
            }
            return sort.order === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
        });
    }, [state.expenses, searchTerm, categoryFilter, startDate, endDate, sort]);

    const summary = useMemo(() => {
        const total = filteredAndSortedExpenses.reduce((sum, e) => sum + e.amount, 0);
        return { total, count: filteredAndSortedExpenses.length };
    }, [filteredAndSortedExpenses]);

    const handleClearSelection = () => { setSelectedIds([]); setIsAllSelected(false); };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedExpenses.map(e => e.id));
            setIsAllSelected(false);
        } else handleClearSelection();
    };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
            if (isAllSelected && newSelection.length < filteredAndSortedExpenses.length) setIsAllSelected(false);
            return newSelection;
        });
    };

    const handleAddNew = () => { setEditingExpense(null); setIsModalOpen(true); };
    const handleEdit = (expense: Expense) => { setEditingExpense(expense); setIsModalOpen(true); setActiveMenuId(null); };
    const handleDelete = (id: string) => { setConfirmDeleteId(id); setActiveMenuId(null); };

    const executeBulkDelete = async () => {
        setIsProcessing(true);
        await deleteExpenses(selectedIds);
        handleClearSelection();
        setIsConfirmBulkDeleteOpen(false);
        setIsProcessing(false);
        toast('Selected expenses deleted.', 'success');
    };
    
    const executeDelete = async () => {
        if (confirmDeleteId) {
            setIsProcessing(true);
            await deleteExpenses([confirmDeleteId]);
            setConfirmDeleteId(null);
            setIsProcessing(false);
            toast('Expense deleted.', 'success');
        }
    };

    const handleExport = (format: 'xlsx' | 'pdf' | 'csv', selectedOnly = false) => {
        const dataToExport = selectedOnly
            ? state.expenses.filter(e => selectedIds.includes(e.id))
            : filteredAndSortedExpenses;

        if (dataToExport.length === 0) {
            toast('No data to export.', 'warning');
            return;
        }

        const headers = ['Date', 'Title', 'Category', 'Amount (₹)', 'Notes'];
        const data = dataToExport.map(e => [
            formatDate(e.date),
            e.title,
            e.category,
            e.amount,
            e.notes || ''
        ]);

        const fileName = `Expenses_Report_${getTodayDateString()}.${format}`;
        const reportTitle = "Expense Ledger Report";
        const currentProfile = state.settings.companyProfile;
        const headerInfo = generateCompanyHeader(reportTitle, currentProfile, {
            'Period': startDate ? `${formatDate(startDate)} to ${endDate ? formatDate(endDate) : 'Today'}` : 'All Time',
            'Category': categoryFilter
        });

        try {
            if (format === 'xlsx') exportToXlsx(reportTitle, headers, data, fileName, headerInfo.excel);
            else if (format === 'csv') exportToCsv(fileName, headers, data, headerInfo.csv);
            else if (format === 'pdf') exportToPdf(reportTitle, headers, data, fileName, currentProfile, headerInfo.pdf);
            toast(`Exported as ${format.toUpperCase()} successfully!`, 'success');
        } catch (error) { toast('Export failed.', 'error'); }
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary dark:text-dark-text-primary h-10 transition-all placeholder:text-gray-400";
    const primaryButtonClasses = "bg-primary text-white font-bold uppercase tracking-widest text-[10px] py-2 px-6 rounded-lg hover:bg-primary-hover shadow-sm hover:shadow-md transition-all h-10 min-w-[140px] flex items-center justify-center gap-2";

    if (!state) return <Spinner />;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <PeriodKPICard 
                    title="Period Total Expenses" 
                    value={formatCurrency(summary.total)} 
                    colorClass="text-rose-600 dark:text-dark-negative" 
                    icon={<svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3s1.343 3 3 3 3 1.343 3 3-1.343 3-3 3m0-12c-1.657 0-3 1.343-3 3s1.343 3 3 3 3 1.343 3 3-1.343 3-3 3m0-12V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>}
                />
                <PeriodKPICard 
                    title="Total Record Count" 
                    value={formatNumber(summary.count, 0)} 
                    colorClass="text-gray-900 dark:text-dark-text-primary" 
                    icon={<svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>}
                />
            </div>

            <Card 
                title="Expense Ledger"
                actions={
                    <div className="flex gap-2 w-full sm:w-auto">
                        <ExportDropdown 
                            onExportExcel={() => handleExport('xlsx')}
                            onExportCSV={() => handleExport('csv')}
                            onExportPDF={() => handleExport('pdf')}
                        />
                        <button data-shortcut="add-new" onClick={handleAddNew} className={primaryButtonClasses}>+ Add Expense</button>
                    </div>
                }
                contentClassName="p-0"
            >
                <BulkActionsToolbar selectedCount={selectedIds.length} totalCount={filteredAndSortedExpenses.length} onClearSelection={handleClearSelection} onSelectAll={() => { setSelectedIds(filteredAndSortedExpenses.map(s => s.id)); setIsAllSelected(true); }} isAllSelected={isAllSelected} isProcessing={isProcessing}>
                    <ExportDropdown 
                        onExportExcel={() => handleExport('xlsx', true)}
                        onExportCSV={() => handleExport('csv', true)}
                        onExportPDF={() => handleExport('pdf', true)}
                    />
                    <button onClick={() => setIsConfirmBulkDeleteOpen(true)} className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-all h-10"><span className="hidden sm:inline">Delete</span></button>
                </BulkActionsToolbar>

                <div className="p-4 border-b border-gray-100 dark:border-dark-border grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-50/30 dark:bg-transparent">
                    <div className="relative">
                        <input type="search" placeholder="Search title or notes..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClasses} />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                        </div>
                    </div>
                    <div className="relative">
                        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className={inputClasses}>
                            <option value="All">All Categories</option>
                            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            {state.customExpenseCategories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                            <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                        </div>
                    </div>
                    <div className="relative">
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClasses} />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 hidden">
                            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                        </div>
                    </div>
                    <div className="relative">
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClasses} />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/80 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-gray-500 dark:text-dark-text-secondary tracking-widest border-b border-gray-100 dark:border-dark-border">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={selectedIds.length > 0 && selectedIds.length < filteredAndSortedExpenses.length} checked={filteredAndSortedExpenses.length > 0 && selectedIds.length === filteredAndSortedExpenses.length} onChange={handleSelectAllOnPage} /></th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Title</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                                <th className="px-6 py-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-dark-border bg-white dark:bg-transparent">
                            {filteredAndSortedExpenses.length > 0 ? filteredAndSortedExpenses.map(e => {
                                const menuItems = [
                                    { label: 'Edit', icon: <EditIcon />, action: () => handleEdit(e) },
                                    { type: 'divider' as const },
                                    { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(e.id), className: 'text-negative' }
                                ];
                                return (
                                <tr key={e.id} className="hover:bg-gray-50/50 dark:hover:bg-dark-primary/10 transition-colors">
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(e.id)} onChange={() => handleSelectOne(e.id)} /></td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-dark-text-secondary">{formatDate(e.date)}</td>
                                    <td className="px-6 py-4 font-medium">
                                        <div className="text-gray-900 dark:text-dark-text-primary font-bold">{e.title}</div>
                                        {e.notes && <div className="text-[10px] text-gray-400 dark:text-dark-text-secondary/60 truncate max-w-[200px] uppercase tracking-tighter">{e.notes}</div>}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-dark-border text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-dark-text-secondary border border-gray-200 dark:border-none">{e.category}</span>
                                    </td>
                                    <td className="px-6 py-4 text-right font-mono font-bold text-rose-600 dark:text-dark-negative">{formatCurrency(e.amount)}</td>
                                    <td className="px-6 py-4 text-center">
                                        <ActionsMenu items={menuItems} isOpen={activeMenuId === e.id} onToggle={() => setActiveMenuId(activeMenuId === e.id ? null : e.id)} onClose={() => setActiveMenuId(null)} />
                                    </td>
                                </tr>
                            )}) : (
                                <tr>
                                    <td colSpan={6} className="px-6 py-16 text-center">
                                        <div className="flex flex-col items-center justify-center text-gray-400 dark:text-dark-text-secondary/40">
                                            <svg className="w-12 h-12 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
                                            <p className="font-bold italic uppercase tracking-widest text-xs">No expense records available</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {isModalOpen && (
                <ExpenseModal 
                    isOpen={isModalOpen} 
                    onClose={() => setIsModalOpen(false)} 
                    appState={appState} 
                    date={editingExpense?.date || getTodayDateString()} 
                    expense={editingExpense}
                    showDateField={true}
                />
            )}
            {isConfirmBulkDeleteOpen && <ConfirmationModal isOpen={isConfirmBulkDeleteOpen} onClose={() => setIsConfirmBulkDeleteOpen(false)} onConfirm={executeBulkDelete} title="Bulk Delete" variant="destructive" isConfirming={isProcessing}><p>Delete {selectedIds.length} items?</p></ConfirmationModal>}
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" isConfirming={isProcessing}><p>Delete this record?</p></ConfirmationModal>}
        </div>
    );
};
