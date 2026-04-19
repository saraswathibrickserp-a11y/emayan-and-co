
import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, Ledger, MasterExpenseItem, BillStatus } from '../../types';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { LedgerModal } from '../../components/LedgerModal';
import { LedgerListView } from '../../components/LedgerListView';
import { LedgerCalendarView } from '../../components/LedgerCalendarView';

interface ProjectLedgerProps {
    project: Project;
    appState: GovAppStateHook;
    onAddLedger: () => void;
    onEditLedger: (ledger: Ledger | null) => void;
    filters: { searchTerm: string; supervisorFilter: string; dateFilter: { start: string; end: string }; amountFilter: { min: string; max: string }; };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectLedgerProps['filters']) => void;
    onSortChange: (sort: ProjectLedgerProps['sort']) => void;
    onEditItem?: (item: MasterExpenseItem) => void;
}

export const ProjectLedger: React.FC<ProjectLedgerProps> = ({ project, appState, onAddLedger, onEditLedger, filters, sort, onFilterChange, onSortChange, onEditItem }) => {
    const { state } = appState;
    
    // View Mode State - Default to 'calendar'
    const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
    
    // Modal State specifically for this page (shared by both views)
    const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
    const [editingLedger, setEditingLedger] = useState<Ledger | null>(null);
    const [modalPreFillDate, setModalPreFillDate] = useState<string>('');

    const handleOpenLedgerModal = (ledger: Ledger | null, dateStr?: string) => {
        setEditingLedger(ledger);
        setModalPreFillDate(dateStr || (ledger ? ledger.date : ''));
        setIsLedgerModalOpen(true);
    };

    const supervisorMap = useMemo(() => new Map(state.supervisors.map(s => [s.id, s.name])), [state.supervisors]);
    const vendorMap = useMemo(() => new Map(state.vendors.map(v => [v.id, v.vendor_name])), [state.vendors]);
    const materialMap = useMemo(() => new Map(state.material_master.map(m => [m.id, m.name])), [state.material_master]);
    const plantMap = useMemo(() => new Map(state.plant.map(p => [p.id, p.name])), [state.plant]);

    // 1. Unified Master Expense Aggregation (Single Source of Truth)
    const allProjectExpenses = useMemo<MasterExpenseItem[]>(() => {
        const items: MasterExpenseItem[] = [];
        const pid = project.id;

        // A. Site Ledger Expenses
        const projectLedgers = state.ledgers.filter(l => l.project_id === pid);
        const ledgerIds = new Set(projectLedgers.map(l => l.id));
        state.ledger_expenses.filter(le => ledgerIds.has(le.ledger_id)).forEach(le => {
            const parent = projectLedgers.find(l => l.id === le.ledger_id);
            if (parent) {
                items.push({
                    id: le.id,
                    date: le.date, 
                    category: le.category,
                    title: le.title,
                    amount: typeof le.amount === 'number' ? le.amount : (Number(le.amount) || 0),
                    source: 'Site Ledger',
                    supervisor: parent.supervisor_id ? supervisorMap.get(parent.supervisor_id) : undefined,
                    originalRef: parent 
                });
            }
        });

        // B. Material Purchases
        state.material_purchases.filter(p => p.project_id === pid).forEach(p => {
            items.push({
                id: p.id,
                date: p.date,
                category: 'Material',
                title: `${materialMap.get(p.material_id) || 'Unknown Material'} (${p.quantity} ${p.unit})`,
                amount: typeof p.total_expenses === 'number' ? p.total_expenses : (Number(p.total_expenses) || 0),
                source: 'Material',
                supervisor: vendorMap.get(p.supplier_id), 
                originalRef: p
            });
        });

        // C. Plant Logs
        state.plant_logs.filter(p => p.project_id === pid).forEach(p => {
            items.push({
                id: p.id,
                date: p.date,
                category: 'Plant',
                title: `${plantMap.get(p.plant_id) || 'Equipment'} Log`,
                amount: typeof p.total_cost === 'number' ? p.total_cost : (Number(p.total_cost) || 0),
                source: 'Plant',
                originalRef: p
            });
        });

        // D. Plant Expenses
        state.plant_expenses.filter(p => p.project_id === pid).forEach(p => {
            items.push({
                id: p.id,
                date: p.date,
                category: 'Plant Expense',
                title: p.particulars,
                amount: typeof p.amount === 'number' ? p.amount : (Number(p.amount) || 0),
                source: 'Plant Expense',
                originalRef: p
            });
        });

        // E. Vehicle Logs
        state.vehicle_logs.filter(v => v.project_id === pid).forEach(v => {
            items.push({
                id: v.id,
                date: v.date,
                category: 'Vehicle',
                title: `${v.vehicle_name} Log`,
                amount: typeof v.total_cost === 'number' ? v.total_cost : (Number(v.total_cost) || 0),
                source: 'Vehicle',
                originalRef: v
            });
        });

        // F. Other Expenses
        state.other_expenses.filter(o => o.project_id === pid).forEach(o => {
            items.push({
                id: o.id,
                date: o.date,
                category: o.category,
                title: o.particulars,
                amount: typeof o.amount === 'number' ? o.amount : (Number(o.amount) || 0),
                source: 'Other',
                supervisor: vendorMap.get(o.vendor_id || ''),
                originalRef: o
            });
        });

        // G. Commissions
        state.commissions.filter(c => c.project_id === pid).forEach(c => {
            items.push({
                id: c.id,
                date: c.date,
                category: 'Commission',
                title: `${c.person_name} (${c.commission_type})`,
                amount: typeof c.amount === 'number' ? c.amount : (Number(c.amount) || 0),
                source: 'Commission',
                originalRef: c
            });
        });

        return items;
    }, [state, project.id, supervisorMap, vendorMap, materialMap, plantMap]);

    // 2. Consistent Filtering & Sorting logic
    const filteredAndSortedItems = useMemo(() => {
        let result = [...allProjectExpenses];

        // Supervisor Filter
        if (filters.supervisorFilter !== 'All') {
            result = result.filter(i => {
                if (i.source === 'Site Ledger') {
                    const parent = i.originalRef as Ledger;
                    return parent.supervisor_id === filters.supervisorFilter;
                }
                return false; 
            });
        }

        // Date Filter
        if (filters.dateFilter.start) result = result.filter(i => i.date.split('T')[0] >= filters.dateFilter.start);
        if (filters.dateFilter.end) result = result.filter(i => i.date.split('T')[0] <= filters.dateFilter.end);
        
        // Amount Filter
        if (filters.amountFilter.min) result = result.filter(i => i.amount >= parseFloat(filters.amountFilter.min));
        if (filters.amountFilter.max) result = result.filter(i => i.amount <= parseFloat(filters.amountFilter.max));

        // Search Search Term
        if (filters.searchTerm) {
            const term = filters.searchTerm.toLowerCase();
            result = result.filter(i => 
                i.title.toLowerCase().includes(term) || 
                i.category.toLowerCase().includes(term) ||
                (i.supervisor && i.supervisor.toLowerCase().includes(term))
            );
        }

        // Sorting
        result.sort((a, b) => {
            const valA = (a as any)[sort.key];
            const valB = (b as any)[sort.key];

            if (sort.key === 'amount') {
                return sort.order === 'asc' ? valA - valB : valB - valA;
            }
            if (sort.key === 'date') {
                return sort.order === 'asc' 
                    ? new Date(a.date).getTime() - new Date(b.date).getTime() 
                    : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
            const strA = String(valA || '');
            const strB = String(valB || '');
            return sort.order === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
        });

        return result;
    }, [allProjectExpenses, filters, sort]);

    // 3. Export Configuration - Exact Column Mapping
    const expenseExportColumns: ExportColumn<MasterExpenseItem>[] = [
        { header: 'Date', accessor: i => formatDate(i.date) },
        { header: 'Category', accessor: i => i.category },
        { header: 'Particular', accessor: i => i.title },
        { header: 'Amount (Rs)', accessor: i => Number(i.amount) || 0 },
        { 
            header: 'Notes', 
            accessor: i => {
                const ref = i.originalRef;
                if (!ref) return '';
                if (i.source === 'Site Ledger') return ref.notes || '';
                if (i.source === 'Material') return ref.notes || '';
                if (i.source === 'Plant') return ref.notes || ref.details || '';
                if (i.source === 'Vehicle') return ref.notes || '';
                if (i.source === 'Other') return ref.notes || '';
                if (i.source === 'Commission') return ref.description || '';
                return '';
            } 
        },
        { header: 'Supervisor', accessor: i => i.supervisor || 'N/A' },
        { header: 'Source', accessor: i => i.source },
    ];

    const activeFiltersForExport = useMemo(() => {
        const f: Record<string, string | number> = {};
        if (filters.searchTerm) f['Search'] = filters.searchTerm;
        if (filters.supervisorFilter !== 'All') f['Supervisor'] = supervisorMap.get(filters.supervisorFilter) || filters.supervisorFilter;
        if (filters.dateFilter.start || filters.dateFilter.end) f['Date Range'] = `${filters.dateFilter.start || 'Start'} to ${filters.dateFilter.end || 'End'}`;
        if (filters.amountFilter.min || filters.amountFilter.max) f['Amount Range'] = `${filters.amountFilter.min || '0'} to ${filters.amountFilter.max || '∞'}`;
        return f;
    }, [filters, supervisorMap]);

    const controlClasses = "text-sm font-medium bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";
    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Action Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                
                {/* View Switcher */}
                <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <button onClick={() => setViewMode('calendar')} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 ${viewMode === 'calendar' ? 'bg-white dark:bg-gray-700 shadow-sm text-gov-orange' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>Calendar</button>
                    <button onClick={() => setViewMode('list')} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm text-gov-orange' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>List</button>
                </div>

                {viewMode === 'list' && (
                    <div className="flex flex-wrap items-center gap-4 w-full md:w-auto flex-1 justify-center md:justify-start">
                        <input 
                            type="search" 
                            placeholder="Search ledgers..." 
                            value={filters.searchTerm} 
                            onChange={e => onFilterChange({...filters, searchTerm: e.target.value})} 
                            className={`${controlClasses} flex-grow md:max-w-xs`} 
                        />
                        <select value={filters.supervisorFilter} onChange={e => onFilterChange({...filters, supervisorFilter: e.target.value})} className={controlClasses}>
                            <option value="All">All Supervisors</option>
                            {state.supervisors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <div className="flex items-center gap-2">
                            <input type="date" value={filters.dateFilter.start} onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, start: e.target.value}})} className={controlClasses} />
                            <span className="text-gray-400">-</span>
                            <input type="date" value={filters.dateFilter.end} onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, end: e.target.value}})} className={controlClasses} />
                        </div>
                    </div>
                )}
                
                <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    {viewMode === 'list' && (
                        <ExportButton 
                            allData={filteredAndSortedItems} 
                            dataIdKey="id" 
                            columns={expenseExportColumns} 
                            fileNamePrefix={`Ledger_Expenses_${project.name}`} 
                            reportTitle="Site Ledger Expense Report" 
                            project={project}
                            filters={activeFiltersForExport}
                        />
                    )}
                    <button onClick={() => handleOpenLedgerModal(null)} className={primaryButtonClasses}>+ Add Entry</button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 min-h-0">
                {viewMode === 'list' ? (
                    <LedgerListView 
                        project={project}
                        appState={appState}
                        items={filteredAndSortedItems} 
                        onEditLedger={(l) => handleOpenLedgerModal(l)}
                        filters={filters}
                        sort={sort}
                        onFilterChange={onFilterChange}
                        onSortChange={onSortChange}
                        onEditItem={onEditItem}
                    />
                ) : (
                    <LedgerCalendarView 
                        project={project}
                        appState={appState}
                        onAddLedger={(date) => handleOpenLedgerModal(null, date)}
                        onEditLedger={(l) => handleOpenLedgerModal(l)}
                    />
                )}
            </div>

            {isLedgerModalOpen && (
                <LedgerModal
                    isOpen={isLedgerModalOpen}
                    onClose={() => setIsLedgerModalOpen(false)}
                    appState={appState}
                    project={project}
                    ledgerToEdit={editingLedger}
                    initialDate={modalPreFillDate}
                />
            )}
        </div>
    );
};
