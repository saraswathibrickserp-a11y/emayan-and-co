
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Card } from '../components/Card';
import { AppStateHook, MaterialLedgers, Purchase, Material, PaymentStatus } from '../types';
import { formatCurrency, formatDate, getTodayDateString, formatNumber } from '../utils/formatters';
import { PurchaseModal } from '../components/PurchaseModal';
import { PurchasePaymentModal } from '../components/PurchasePaymentModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { Checkbox } from '../components/Checkbox';
import { BulkActionsToolbar } from '../components/BulkActionsToolbar';
import { ActionsMenu, ActionMenuItem, ActionMenuDivider } from '../components/ActionsMenu';
import { ExportDropdown } from '../components/ExportDropdown';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateCompanyHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { ImportModal, ImportColumn } from '../components/ImportModal';
import { parseDateCell } from '../utils/importUtils';
import { motion } from 'framer-motion';
import { UNIT_CONVERSIONS, getDefaultUnit } from '../utils/units';
import { Spinner } from '../components/Spinner';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ImportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M5 12l7 7 7-7"/></svg>;
const PaymentIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;

const StatusPill: React.FC<{ status: PaymentStatus }> = ({ status }) => {
    const colorMap = {
        'Paid': 'bg-positive/10 text-positive dark:bg-dark-positive/20 dark:text-dark-positive',
        'Partially Paid': 'bg-warning/10 text-warning dark:bg-dark-warning/20 dark:text-dark-warning',
        'Unpaid': 'bg-negative/10 text-negative dark:bg-dark-negative/20 dark:text-dark-negative',
    };
    return (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tighter sm:text-xs sm:tracking-normal ${colorMap[status]}`}>
            {status}
        </span>
    );
};

interface PurchasesProps {
    appState: AppStateHook;
    materialLedgers: MaterialLedgers;
}

export const Purchases: React.FC<PurchasesProps> = ({ appState, materialLedgers }) => {
    const { state, deletePurchases, addMultiplePurchases } = appState;
    
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedPurchaseForPayment, setSelectedPurchaseForPayment] = useState<Purchase | null>(null);
    const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [materialFilter, setMaterialFilter] = useState<Material | 'All'>('All');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    
    const vendorMap = React.useMemo(() => new Map((state?.vendors || []).map(v => [v.id, v.name])), [state?.vendors]);
    const vendorNameMap = React.useMemo(() => new Map((state?.vendors || []).map(v => [v.name.toLowerCase(), v.id])), [state?.vendors]);

    const filteredAndSortedPurchases = useMemo(() => {
        if (!state) return [];
        let items = state.purchases.filter(p => {
            const vendorName = vendorMap.get(p.vendorId || '')?.toLowerCase() || '';
            const searchLower = searchTerm.toLowerCase();
            const searchMatch = !searchTerm || p.material.toLowerCase().includes(searchLower) || vendorName.includes(searchLower);
            const materialMatch = materialFilter === 'All' || p.material === materialFilter;
            const dateMatch = (!startDate || p.date >= startDate) && (!endDate || p.date <= endDate);
            return searchMatch && materialMatch && dateMatch;
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'date':
                    valA = new Date(a.date).getTime();
                    valB = new Date(b.date).getTime();
                    break;
                case 'quantity':
                    valA = a.quantity;
                    valB = b.quantity;
                    break;
                case 'amount':
                    valA = a.amount;
                    valB = b.amount;
                    break;
                case 'pending':
                    const paidA = a.payments.reduce((sum, pm) => sum + pm.amount, 0);
                    const paidB = b.payments.reduce((sum, pm) => sum + pm.amount, 0);
                    valA = a.amount - paidA;
                    valB = b.amount - paidB;
                    break;
                default:
                    return 0;
            }
            return sort.order === 'asc' ? valA - valB : valB - valA;
        });
    }, [state.purchases, searchTerm, materialFilter, sort, vendorMap, startDate, endDate]);
    
    const handleClearSelection = () => { setSelectedIds([]); setIsAllSelected(false); };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedPurchases.map(p => p.id));
            setIsAllSelected(false);
        } else handleClearSelection();
    };

    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredAndSortedPurchases.map(p => p.id));
        setIsAllSelected(true);
    };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
            if (isAllSelected && newSelection.length < filteredAndSortedPurchases.length) setIsAllSelected(false);
            return newSelection;
        });
    };

    const handleAddNew = () => { setEditingPurchase(null); setIsModalOpen(true); };
    const handleEdit = (purchase: Purchase) => { setEditingPurchase(purchase); setIsModalOpen(true); setActiveMenuId(null); };
    const handleViewPayments = (purchase: Purchase) => { setSelectedPurchaseForPayment(purchase); setIsPaymentModalOpen(true); setActiveMenuId(null); };
    const handleDelete = (id: string) => { setConfirmDeleteId(id); setActiveMenuId(null); };

    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        await deletePurchases(selectedIds);
        handleClearSelection();
        setIsConfirmModalOpen(false);
        setIsProcessing(false);
        toast('Selected purchases deleted.', 'success');
    };
    
    const executeDelete = async () => {
        if (confirmDeleteId) {
            setIsProcessing(true);
            await deletePurchases([confirmDeleteId]);
            setConfirmDeleteId(null);
            setIsProcessing(false);
            toast('Purchase deleted.', 'success');
        }
    };
    
    const handleImport = (data: any[]) => {
        const findKey = (row: any, keys: string[]) => {
            for (const key of keys) {
                const rowKey = Object.keys(row).find(k => k.toLowerCase().trim() === key.toLowerCase().trim());
                if (rowKey) return row[rowKey];
            }
            return null;
        };

        const purchasesToImport = data.map(row => {
            const vendorName = String(findKey(row, ['Vendor', 'Supplier', 'Vendor Name']) || '').toLowerCase();
            return {
                date: parseDateCell(findKey(row, ['Date', 'Purchase Date'])),
                material: findKey(row, ['Material', 'Item']) as Material,
                quantity: parseFloat(findKey(row, ['Quantity', 'Qty', 'KG'])),
                amount: parseFloat(findKey(row, ['Amount', 'Total', 'Price', 'Total Amount'])),
                vendorId: vendorNameMap.get(vendorName),
            }
        });
        return addMultiplePurchases(purchasesToImport);
    };

    const handleExport = (format: 'xlsx' | 'pdf' | 'csv', props: { getData: () => (string | number)[][], headers: string[], fileNamePrefix: string, reportTitle: string, filters?: any }) => {
        const { getData, headers, fileNamePrefix, reportTitle, filters } = props;
        const data = getData();
        if (data.length === 0) { toast('No data to export.', 'warning'); return; }
        const date = new Date().toISOString().split('T')[0];
        const fileName = `${fileNamePrefix.replace(/ /g, '_')}_${date}.${format}`;
        const currentProfile = state.settings.companyProfile;
        const headerInfo = generateCompanyHeader(reportTitle, currentProfile, filters);
        
        try {
          if (format === 'xlsx') exportToXlsx(reportTitle, headers, data, fileName, headerInfo.excel);
          else if (format === 'csv') exportToCsv(fileName, headers, data, headerInfo.csv);
          else if (format === 'pdf') exportToPdf(reportTitle, headers, data, fileName, currentProfile, headerInfo.pdf);
          toast(`Exported as ${format.toUpperCase()} successfully!`, 'success');
        } catch (error) { toast('Export failed.', 'error'); }
    };

    const inventoryExportProps = {
        getData: () => state.materials.map(mat => [mat, materialLedgers[mat]?.totalQuantity || 0, materialLedgers[mat]?.avgCost || 0, materialLedgers[mat]?.totalValue || 0]),
        headers: ['Material', 'Quantity (kg)', 'Avg Rate (Rs./kg)', 'Total Value (Rs.)'],
        fileNamePrefix: "Inventory_Status",
        reportTitle: "Inventory Status",
    };

    const purchasesExportProps = {
        getData: () => filteredAndSortedPurchases.map(p => {
            const unit = p.unit || getDefaultUnit(p.material);
            const displayQty = unit === 'Unit' ? p.quantity : p.quantity / UNIT_CONVERSIONS[unit as keyof typeof UNIT_CONVERSIONS];
            return [
                formatDate(p.date), 
                vendorMap.get(p.vendorId || '') || 'N/A', 
                p.material, 
                `${formatNumber(displayQty)} ${unit}`, 
                p.amount, 
                p.payments.reduce((s, pm) => s + pm.amount, 0), 
                p.amount - p.payments.reduce((s, pm) => s + pm.amount, 0), 
                p.paymentStatus
            ];
        }),
        headers: ['Date', 'Vendor', 'Material', 'Qty', 'Amount (Rs.)', 'Paid (Rs.)', 'Pending (Rs.)', 'Status'],
        fileNamePrefix: "Purchases",
        reportTitle: "Purchase History",
    };

    const inputClasses = "w-full text-xs sm:text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-2 sm:px-3 py-2 h-10 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:text-dark-text-primary transition-all";
    const primaryButtonClasses = "bg-primary text-white font-bold uppercase tracking-widest py-2 px-3 sm:px-4 rounded-lg hover:bg-primary-hover transition-all text-xs sm:text-sm shadow-md whitespace-nowrap h-10 flex items-center justify-center min-w-[120px]";
    const secondaryButtonClasses = "bg-white dark:bg-dark-card border border-border dark:border-dark-border text-text-muted dark:text-dark-text-primary font-bold uppercase tracking-widest py-2 px-3 sm:px-4 rounded-lg hover:bg-gray-50 transition-all text-xs sm:text-sm shadow-sm flex items-center gap-1 sm:gap-2 whitespace-nowrap h-10";

    if (!state) return <Spinner />;

    return (
        <div className="space-y-6 max-w-full overflow-hidden">
            <Card 
                title="Inventory Status"
                actions={<ExportDropdown onExportExcel={() => handleExport('xlsx', inventoryExportProps)} onExportCSV={() => handleExport('csv', inventoryExportProps)} onExportPDF={() => handleExport('pdf', inventoryExportProps)} />}
                contentClassName="p-0 overflow-hidden"
                className="bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-2xl shadow-sm"
            >
                 <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left min-w-[600px]">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                            <tr>
                                <th className="px-4 sm:px-6 py-4">Material</th>
                                <th className="px-4 sm:px-6 py-4 text-right">Quantity (kg)</th>
                                <th className="px-4 sm:px-6 py-4 text-right">Avg Rate (Rs.)</th>
                                <th className="px-4 sm:px-6 py-4 text-right">Value (Rs.)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border text-xs sm:text-sm bg-white dark:bg-transparent">
                            {state.materials.map(mat => (
                                <tr key={mat} className="hover:bg-gray-50 dark:hover:bg-dark-primary/10 transition-colors">
                                    <td className="px-4 sm:px-6 py-4 font-bold text-text-primary dark:text-dark-text-primary">{mat}</td>
                                    <td className="px-4 sm:px-6 py-4 text-right font-mono text-text-muted dark:text-dark-text-secondary">{formatNumber(materialLedgers[mat]?.totalQuantity || 0, 1)}</td>
                                    <td className="px-4 sm:px-6 py-4 text-right font-mono text-primary font-bold">{formatCurrency(materialLedgers[mat]?.avgCost || 0)}</td>
                                    <td className="px-4 sm:px-6 py-4 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(materialLedgers[mat]?.totalValue || 0)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            <Card 
                title="Purchase History"
                actions={
                <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
                     <button onClick={() => setIsImportModalOpen(true)} className={secondaryButtonClasses}><ImportIcon /> <span className="hidden sm:inline">Import</span></button>
                     <ExportDropdown onExportExcel={() => handleExport('xlsx', purchasesExportProps)} onExportCSV={() => handleExport('csv', purchasesExportProps)} onExportPDF={() => handleExport('pdf', purchasesExportProps)} />
                     <button data-shortcut="add-new" onClick={handleAddNew} className={primaryButtonClasses}>+ New Purchase</button>
                </div>
                }
                contentClassName="p-0 overflow-hidden"
                className="bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-2xl shadow-sm"
            >
                <BulkActionsToolbar selectedCount={selectedIds.length} totalCount={filteredAndSortedPurchases.length} onClearSelection={handleClearSelection} onSelectAll={handleSelectAllAcrossPages} isAllSelected={isAllSelected} isProcessing={isProcessing}>
                    <button onClick={() => setIsConfirmModalOpen(true)} className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest hover:bg-red-700 transition-all"><TrashIcon /> <span>Delete</span></button>
                </BulkActionsToolbar>

                <div className="p-3 sm:p-4 border-b border-border dark:border-dark-border bg-gray-50/30 dark:bg-dark-content-area/20">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                        <input type="search" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClasses} />
                        <select value={materialFilter} onChange={e => setMaterialFilter(e.target.value as any)} className={inputClasses}>
                            <option value="All">All Materials</option>
                            {state.materials.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClasses} title="From Date" />
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClasses} title="To Date" />
                    </div>
                </div>
               
                <div className="overflow-x-auto custom-scrollbar max-w-full">
                    <table className="w-full text-xs sm:text-sm text-left min-w-[800px]">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border sticky top-0 z-10">
                            <tr>
                                <th className="p-3 sm:p-4 w-4"><Checkbox indeterminate={selectedIds.length > 0 && selectedIds.length < filteredAndSortedPurchases.length} checked={filteredAndSortedPurchases.length > 0 && selectedIds.length === filteredAndSortedPurchases.length} onChange={handleSelectAllOnPage} /></th>
                                <th className="px-4 py-4">Date</th>
                                <th className="px-4 py-4">Vendor</th>
                                <th className="px-4 py-4">Material & Qty</th>
                                <th className="px-4 py-4 text-right">Total (Rs.)</th>
                                <th className="px-4 py-4 text-right">Pending (Rs.)</th>
                                <th className="px-4 py-4 text-center">Status</th>
                                <th className="px-4 py-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                            {filteredAndSortedPurchases.map(p => {
                                const totalPaid = p.payments.reduce((s, pm) => s + pm.amount, 0);
                                const pending = Math.max(0, p.amount - totalPaid);
                                const menuItems = [
                                    { label: 'Payments', icon: <PaymentIcon />, action: () => handleViewPayments(p) },
                                    { label: 'Edit', icon: <EditIcon />, action: () => handleEdit(p) },
                                    { type: 'divider' as const },
                                    { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(p.id), className: 'text-negative' }
                                ];
                                
                                const unit = p.unit || getDefaultUnit(p.material);
                                const displayQty = unit === 'Unit' ? p.quantity : p.quantity / UNIT_CONVERSIONS[unit as keyof typeof UNIT_CONVERSIONS];

                                return (
                                <tr key={p.id} className={`${selectedIds.includes(p.id) ? 'bg-primary/5' : ''} hover:bg-gray-50 dark:hover:bg-dark-primary/10 transition-colors`}>
                                    <td className="p-3 sm:p-4"><Checkbox checked={selectedIds.includes(p.id)} onChange={() => handleSelectOne(p.id)} /></td>
                                    <td className="px-4 py-4 whitespace-nowrap text-text-muted dark:text-dark-text-secondary">{formatDate(p.date)}</td>
                                    <td className="px-4 py-4 font-bold text-text-primary dark:text-dark-text-primary truncate max-w-[150px]">{vendorMap.get(p.vendorId || '') || 'N/A'}</td>
                                    <td className="px-4 py-4">
                                        <div className="font-bold text-text-primary dark:text-dark-text-primary">{p.material}</div>
                                        <div className="text-[10px] sm:text-xs font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-tighter">
                                            {formatNumber(displayQty)} {unit}
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(p.amount)}</td>
                                    <td className={`px-4 py-4 text-right font-mono ${pending > 0.01 ? 'text-negative font-bold' : 'text-positive font-bold'}`}>{formatCurrency(pending)}</td>
                                    <td className="px-4 py-4 text-center"><StatusPill status={p.paymentStatus} /></td>
                                    <td className="px-4 py-4 text-center">
                                        <ActionsMenu
                                            items={menuItems}
                                            isOpen={activeMenuId === p.id}
                                            onToggle={(e) => { 
                                              e.stopPropagation(); 
                                              setActiveMenuId(activeMenuId === p.id ? null : p.id); 
                                            }}
                                            onClose={() => setActiveMenuId(null)}
                                        />
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </Card>

            {isModalOpen && <PurchaseModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} appState={appState} purchaseToEdit={editingPurchase} materialLedgers={materialLedgers} />}
            {isPaymentModalOpen && selectedPurchaseForPayment && <PurchasePaymentModal isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} appState={appState} purchase={selectedPurchaseForPayment} />}
            {isImportModalOpen && <ImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} onImport={handleImport} entityName="Purchases" columns={[{ key: 'Date', label: 'Date' }, { key: 'Material', label: 'Material' }, { key: 'Quantity', label: 'Qty' }, { key: 'Amount', label: 'Amount' }, { key: 'Vendor', label: 'Vendor' }]} sampleData={[[getTodayDateString(), 'White Ash', 5000, 25000, 'Vendor Name']]} />}
            {isConfirmModalOpen && <ConfirmationModal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} onConfirm={handleDeleteSelected} title="Bulk Delete" variant="destructive" isConfirming={isProcessing}><p>Delete {selectedIds.length} selected items?</p></ConfirmationModal>}
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Delete Purchase" variant="destructive" isConfirming={isProcessing}><p>Delete this purchase record?</p></ConfirmationModal>}
        </div>
    );
};
