
import React, { useState, useMemo, useRef } from 'react';
import { Card } from './Card';
import { AppStateHook, MaterialLedgers, FinishedGoods, ProductionRun, AssignedWorker } from '../types';
import { formatCurrency, formatDate, formatNumber, getTodayDateString } from '../utils/formatters';
import { ProductionModal } from './ProductionModal';
import { ConfirmationModal } from './ConfirmationModal';
import { Checkbox } from './Checkbox';
import { BulkActionsToolbar } from './BulkActionsToolbar';
import { ActionsMenu, ActionMenuItem, ActionMenuDivider } from './ActionsMenu';
import { ExportDropdown } from './ExportDropdown';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateCompanyHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { ImportModal, ImportColumn } from './ImportModal';
import { Spinner } from './Spinner';
import { parseDateCell, checkUnifiedStockRegisterFormat } from '../utils/importUtils';
import { processTransactions } from '../utils/calculations';

// FIX: Updated icon components to accept props to resolve TypeScript "IntrinsicAttributes" errors.
const EditIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ImportIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12 3v12M5 12l7 7 7-7"/></svg>;
const UserIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>;


const PeriodKPICard: React.FC<{ title: string; value: string; colorClass?: string; icon?: React.ReactNode }> = ({ title, value, colorClass = "text-gray-900 dark:text-dark-text-primary", icon }) => (
    <div className="p-6 bg-white dark:bg-dark-card rounded-3xl border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-md transition-all duration-300 group relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 opacity-[0.03] rounded-full bg-primary transition-transform group-hover:scale-150" />
        <div className="flex justify-between items-start mb-4 relative z-10">
            <h3 className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-[0.2em] group-hover:text-primary transition-colors">{title}</h3>
            {icon && <span className="text-primary opacity-40">{icon}</span>}
        </div>
        <p className={`text-3xl font-bold font-mono tracking-tighter relative z-10 ${colorClass}`}>{value}</p>
    </div>
);

interface ProductionListViewProps {
    appState: AppStateHook;
    materialLedgers: MaterialLedgers;
    finishedGoods: FinishedGoods;
}

export const ProductionListView: React.FC<ProductionListViewProps> = ({ appState, materialLedgers, finishedGoods }) => {
    const { state, deleteProductionRuns, addMultipleProductionRuns, importUnifiedStockRegister } = appState;
    
    // Guard against null state
    if (!state) {
        return <Spinner />;
    }
    
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [editingRun, setEditingRun] = useState<ProductionRun | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });
    
    const headerCheckboxRef = useRef<HTMLInputElement>(null);

    const { productionRunsWithCost } = useMemo(() => processTransactions(state), [state]);

    const filteredAndSortedRuns = useMemo(() => {
        let items = productionRunsWithCost.filter(run => {
            return (!startDate || run.date >= startDate) && (!endDate || run.date <= endDate);
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch (sort.key) {
                case 'bricksProduced':
                    valA = a.bricksProduced;
                    valB = b.bricksProduced;
                    break;
                case 'totalMaterialCost':
                    valA = a.totalMaterialCost;
                    valB = b.totalMaterialCost;
                    break;
                default: // date
                    valA = new Date(a.date).getTime();
                    valB = new Date(b.date).getTime();
            }
            return sort.order === 'asc' ? valA - valB : valB - valA;
        });
    }, [productionRunsWithCost, startDate, endDate, sort]);

    const periodSummary = useMemo(() => {
        const totalBricks = filteredAndSortedRuns.reduce((sum, run) => sum + run.bricksProduced, 0);
        const totalCost = filteredAndSortedRuns.reduce((sum, run) => sum + run.totalMaterialCost, 0);
        const avgCost = totalBricks > 0 ? totalCost / totalBricks : 0;
        return { totalBricks, totalCost, avgCost };
    }, [filteredAndSortedRuns]);
    
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedRuns.map(p => p.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    
    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredAndSortedRuns.map(p => p.id));
        setIsAllSelected(true);
    };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
            if (isAllSelected && newSelection.length < filteredAndSortedRuns.length) {
                setIsAllSelected(false);
            }
            return newSelection;
        });
    };

    const handleAddNew = () => {
        setEditingRun(null);
        setIsModalOpen(true);
    };

    const handleEdit = (run: ProductionRun) => {
        setEditingRun(run);
        setIsModalOpen(true);
        setActiveMenuId(null);
    };

    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        await new Promise(res => setTimeout(res, 300));
        deleteProductionRuns(selectedIds);
        handleClearSelection();
        setIsConfirmModalOpen(false);
        setIsProcessing(false);
    };
    
    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = async () => {
        if (confirmDeleteId) {
            setIsProcessing(true);
            await new Promise(res => setTimeout(res, 300));
            deleteProductionRuns([confirmDeleteId]);
            setConfirmDeleteId(null);
            setIsProcessing(false);
        }
    };
    
    const handleImport = async (data: any[]): Promise<{ imported: number, skipped: number }> => {
        if (checkUnifiedStockRegisterFormat(data)) {
             const result = await importUnifiedStockRegister(data);
             if (result.production > 0 || result.sales > 0) {
                 toast(`Import Successful: ${result.production} Production Runs, ${result.sales} Sales.`, 'success');
             } else {
                 toast('No new records found in file.', 'info');
             }
             return { imported: result.production, skipped: 0 };
        }
    
        const findKey = (row: any, keys: string[]) => {
            for (const key of keys) {
                const rowKey = Object.keys(row).find(k => k.toLowerCase().trim() === key.toLowerCase().trim());
                if (rowKey) return row[rowKey];
            }
            return null;
        };

        const runsToImport = data.map(row => ({
            date: parseDateCell(findKey(row, ['Date', 'Production Date'])),
            bricksProduced: parseFloat(findKey(row, ['Bricks Produced', 'Bricks', 'Quantity'])),
        }));
        
        return addMultipleProductionRuns(runsToImport);
    };

    const handleExport = (format: 'xlsx' | 'pdf' | 'csv', selectedOnly = false) => {
        const dataToExport = selectedOnly
            ? productionRunsWithCost.filter(p => selectedIds.includes(p.id))
            : filteredAndSortedRuns;

        if (dataToExport.length === 0) {
            toast('No data to export.', 'warning');
            return;
        }

        // Clean headers for professional look
        const headers = ['Date', 'Produced (Bricks)', 'Workers Assigned', ...state.materials.map(m => `${m} (kg)`), 'Total Cost (₹)'];
        
        const data = dataToExport.map(run => [
            formatDate(run.date),
            run.bricksProduced,
            run.assignedWorkers?.map(w => w.worker_name).join(', ') || 'N/A',
            ...state.materials.map(mat => run.materialConsumption[mat]?.quantityUsed || 0),
            run.totalMaterialCost
        ]);

        // Add summary row to body data for non-Excel formats if needed, or handle in exporter
        const separatorRow = Array(headers.length).fill('');
        const grandTotalRow = ['', '', 'GRAND TOTAL', ...state.materials.map((_, i) => ''), periodSummary.totalCost];
        
        const summaryRows = [
            ['', 'Summary'],
            ['', 'Total Produced', periodSummary.totalBricks],
            ['', 'Total Material Cost', periodSummary.totalCost],
            ['', 'Avg Cost per Brick', periodSummary.avgCost],
        ].map(row => [...row, ...Array(headers.length - row.length).fill('')]);

        const date = new Date().toISOString().split('T')[0];
        const fileName = `${selectedOnly ? 'Selected_' : ''}Production_Report_${date}.${format}`;
        
        const headerInfo = generateCompanyHeader("Production History Report", state.settings.companyProfile, {
            'Start Date': startDate || 'All Time',
            'End Date': endDate || 'Today',
        });

        try {
            if (format === 'xlsx') {
                exportToXlsx("Production History", headers, data, fileName, headerInfo.excel);
            } else {
                const finalReportData = [...data, separatorRow, grandTotalRow, separatorRow, ...summaryRows];
                if (format === 'pdf') {
                    exportToPdf("Production History Report", headers, finalReportData, fileName, state.settings.companyProfile, headerInfo.pdf);
                } else if (format === 'csv') {
                    exportToCsv(fileName, headers, finalReportData, headerInfo.csv);
                }
            }
            toast(`Exported successfully!`, 'success');
        } catch (error) {
            console.error(error);
            toast('Export failed.', 'error');
        }
    };

    const primaryButtonClasses = "bg-primary hover:bg-primary-hover text-white font-bold py-2 px-6 rounded-xl transition-all shadow-md active:scale-95 text-xs uppercase tracking-widest whitespace-nowrap h-10 flex items-center justify-center min-w-[120px] flex-1 sm:flex-none";
    const secondaryButtonClasses = "bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-gray-700 dark:text-dark-text-primary font-bold py-2 px-4 rounded-xl hover:bg-gray-50 dark:hover:bg-dark-card/80 transition-all shadow-sm active:scale-95 text-[10px] uppercase tracking-widest flex items-center gap-2 whitespace-nowrap h-10 flex-1 sm:flex-none";
    const inputClasses = "w-full text-xs font-bold uppercase tracking-widest bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 text-gray-900 dark:text-dark-text-primary transition-all";
    const controlButtonClasses = "w-full text-xs font-bold uppercase tracking-widest bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-xl px-4 py-2.5 text-gray-900 dark:text-dark-text-primary hover:border-gray-400 dark:hover:border-gray-500 transition-all cursor-pointer";

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredAndSortedRuns.length;
    const isHeaderChecked = filteredAndSortedRuns.length > 0 && selectedIds.length === filteredAndSortedRuns.length;

    return (
        <div className="space-y-6 max-w-full overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <PeriodKPICard 
                    title="Total Bricks (Period)" 
                    value={formatNumber(periodSummary.totalBricks, 0)} 
                    colorClass="text-secondary dark:text-dark-primary" 
                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>}
                />
                <PeriodKPICard 
                    title="Total Cost (Period)" 
                    value={formatCurrency(periodSummary.totalCost)} 
                    colorClass="text-negative dark:text-dark-negative" 
                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                />
                <PeriodKPICard 
                    title="Avg Cost / Brick" 
                    value={formatCurrency(periodSummary.avgCost)} 
                    colorClass="text-text-primary dark:text-dark-text-primary" 
                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
                />
            </div>

            <Card 
                title="Production History"
                actions={
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
                    <button onClick={() => setIsImportModalOpen(true)} className={secondaryButtonClasses}>
                        <ImportIcon /> <span className="sm:inline">Import</span>
                    </button>
                    <div className="flex-1 sm:flex-none">
                        <ExportDropdown 
                            onExportExcel={() => handleExport('xlsx')}
                            onExportCSV={() => handleExport('csv')}
                            onExportPDF={() => handleExport('pdf')}
                        />
                    </div>
                    <button data-shortcut="add-new" onClick={handleAddNew} className={primaryButtonClasses}>
                        + Add Production
                    </button>
                </div>
                }
                contentClassName='p-0'
            >
                <BulkActionsToolbar
                    selectedCount={selectedIds.length}
                    totalCount={filteredAndSortedRuns.length}
                    onClearSelection={handleClearSelection}
                    onSelectAll={handleSelectAllAcrossPages}
                    isAllSelected={isAllSelected}
                    isProcessing={isProcessing}
                >
                     <ExportDropdown 
                        onExportExcel={() => handleExport('xlsx', true)}
                        onExportCSV={() => handleExport('csv', true)}
                        onExportPDF={() => handleExport('pdf', true)}
                    />
                    <button
                        onClick={() => setIsConfirmModalOpen(true)}
                        className="p-2 px-4 flex items-center gap-2 rounded-xl bg-negative hover:bg-negative-hover text-white text-xs font-bold uppercase tracking-widest transition-all shadow-md active:scale-95"
                        title="Delete selected items"
                    >
                        <TrashIcon />
                        <span className="hidden sm:inline">Delete</span>
                    </button>
                </BulkActionsToolbar>
                <div className="p-6 border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-dark-card/20">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-[0.2em] ml-1">From Date</label>
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClasses} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-[0.2em] ml-1">To Date</label>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClasses} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-[0.2em] ml-1">Sort by</label>
                            <select value={`${sort.key}-${sort.order}`} onChange={e => { const [key, order] = e.target.value.split('-'); setSort({ key, order: order as 'asc' | 'desc' }); }} className={controlButtonClasses}>
                                <option value="date-desc">Date (Newest)</option>
                                <option value="date-asc">Date (Oldest)</option>
                                <option value="bricksProduced-desc">Bricks (High-Low)</option>
                                <option value="bricksProduced-asc">Bricks (Low-High)</option>
                                <option value="totalMaterialCost-desc">Cost (High-Low)</option>
                                <option value="totalMaterialCost-asc">Cost (Low-High)</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-gray-500 dark:text-dark-text-secondary tracking-[0.2em] border-b border-gray-100 dark:border-dark-border">
                            <tr>
                                <th scope="col" className="px-6 py-5 w-4">
                                    <Checkbox
                                        ref={headerCheckboxRef}
                                        indeterminate={isIndeterminate}
                                        checked={isHeaderChecked}
                                        onChange={handleSelectAllOnPage}
                                        aria-label="Select all production runs"
                                    />
                                </th>
                                <th scope="col" className="px-6 py-5">Date</th>
                                <th scope="col" className="px-6 py-5 text-right">Bricks Produced</th>
                                <th scope="col" className="px-6 py-5 text-right">Workers Assigned</th>
                                <th scope="col" className="px-6 py-5 text-right">Material Cost</th>
                                <th scope="col" className="px-6 py-5 text-right">Cost per Brick</th>
                                <th scope="col" className="px-6 py-5 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-dark-border bg-white dark:bg-transparent">
                            {filteredAndSortedRuns.map(run => {
                                const menuItems = [
                                    { label: 'Edit Run', icon: <EditIcon />, action: () => handleEdit(run) },
                                    { type: 'divider' as const },
                                    { label: 'Delete Run', icon: <TrashIcon />, action: () => handleDelete(run.id), className: 'text-rose-600 dark:text-dark-negative' }
                                ];

                                return (
                                <tr key={run.id} className={`transition-all duration-200 ${selectedIds.includes(run.id) ? 'bg-blue-50/50 dark:bg-dark-primary/10' : ''} hover:bg-gray-50 dark:hover:bg-dark-row-alt/30 border-b border-gray-100 dark:border-dark-border last:border-0 group`}>
                                    <td className="px-6 py-5">
                                        <Checkbox
                                            checked={selectedIds.includes(run.id)}
                                            onChange={() => handleSelectOne(run.id)}
                                            aria-label={`Select production run ${run.id}`}
                                        />
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap text-gray-900 dark:text-dark-text-primary font-bold">{formatDate(run.date)}</td>
                                    <td className="px-6 py-5 whitespace-nowrap text-gray-900 dark:text-dark-text-primary text-right font-bold font-mono tracking-tighter text-lg">{formatNumber(run.bricksProduced, 0)}</td>
                                    <td className="px-6 py-5 whitespace-nowrap text-gray-500 dark:text-dark-text-secondary text-right font-mono text-xs">
                                        <div className="group relative inline-flex items-center bg-gray-50 dark:bg-dark-border px-3 py-1.5 rounded-lg border border-gray-200 dark:border-dark-border shadow-sm">
                                            <UserIcon className="inline-block mr-2 text-blue-600/70 dark:text-dark-primary" /> 
                                            <span className="font-bold text-gray-900 dark:text-dark-text-primary">{run.assignedWorkers?.length || 0}</span>
                                            {run.assignedWorkers && run.assignedWorkers.length > 0 && (
                                                <div className="absolute top-full right-0 mt-2 hidden group-hover:block bg-[#111827] text-white text-[10px] p-3 rounded-xl shadow-2xl z-20 border border-none min-w-[180px]">
                                                    <p className="font-bold uppercase tracking-widest text-white/40 mb-2 border-b border-white/10 pb-1">Assigned Workers</p>
                                                    {run.assignedWorkers.map(w => (
                                                        <p key={w.worker_id} className="py-1 border-b border-white/5 last:border-0 flex justify-between">
                                                            <span>{w.worker_name}</span>
                                                            <span className="opacity-40">{w.group_name}</span>
                                                        </p>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap text-rose-600 dark:text-dark-negative text-right font-mono font-bold text-base">{formatCurrency(run.totalMaterialCost)}</td>
                                    <td className="px-6 py-5 whitespace-nowrap text-gray-500 dark:text-dark-text-secondary text-right font-mono text-xs font-bold">{formatCurrency(run.bricksProduced > 0 ? run.totalMaterialCost / run.bricksProduced : 0)}</td>
                                    <td className="px-6 py-5 whitespace-nowrap text-center">
                                        <ActionsMenu
                                            items={menuItems}
                                            isOpen={activeMenuId === run.id}
                                            onToggle={(e) => { 
                                              e.stopPropagation(); 
                                              setActiveMenuId(activeMenuId === run.id ? null : run.id); 
                                            }}
                                            onClose={() => setActiveMenuId(null)}
                                        />
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                     {filteredAndSortedRuns.length === 0 && (
                        <div className="text-center py-24 text-gray-500 dark:text-dark-text-secondary bg-white dark:bg-dark-card">
                            <div className="w-16 h-16 bg-gray-50 dark:bg-dark-border rounded-full flex items-center justify-center mx-auto mb-4 opacity-40">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                </svg>
                            </div>
                            <p className="font-bold uppercase tracking-widest text-xs">No production records found.</p>
                        </div>
                    )}
                </div>
            </Card>
            
            {isModalOpen && (
                <ProductionModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    appState={appState}
                    runToEdit={editingRun}
                    materialLedgers={materialLedgers}
                />
            )}
            {isImportModalOpen && (
                 <ImportModal 
                    isOpen={isImportModalOpen}
                    onClose={() => setIsImportModalOpen(false)}
                    onImport={handleImport}
                    entityName="Production Runs"
                    columns={[{ key: 'Date', label: 'Date', hint: 'YYYY-MM-DD' }, { key: 'BricksProduced', label: 'Bricks Produced' }]}
                    sampleData={[[getTodayDateString(), 5500]]}
                />
            )}
            {isConfirmModalOpen && (
                <ConfirmationModal
                    isOpen={isConfirmModalOpen}
                    onClose={() => setIsConfirmModalOpen(false)}
                    onConfirm={handleDeleteSelected}
                    title="Confirm Deletion"
                    variant="destructive"
                    confirmText="Delete"
                    isConfirming={isProcessing}
                >
                    <p>Are you sure you want to delete {selectedIds.length} selected production run(s)?</p>
                    <p className="mt-2 font-semibold">This action cannot be undone.</p>
                </ConfirmationModal>
            )}
            {confirmDeleteId && (
                <ConfirmationModal
                    isOpen={!!confirmDeleteId}
                    onClose={() => setConfirmDeleteId(null)}
                    onConfirm={executeDelete}
                    title="Confirm Deletion"
                    variant="destructive"
                    confirmText="Delete"
                    isConfirming={isProcessing}
                >
                    <p>Are you sure you want to delete this production run?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};
