import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../components/Card';
import { AppStateHook, FinishedGoods, Sale, PaymentStatus, Payment, PaymentMode, PAYMENT_MODES, Invoice, LabourType } from '../types';
import { formatCurrency, formatDate, getTodayDateString, formatNumber } from '../utils/formatters';
import { SalesModal } from '../components/SalesModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { Checkbox } from '../components/Checkbox';
import { BulkActionsToolbar } from '../components/BulkActionsToolbar';
import { toast } from '../utils/toast';
import { Modal } from '../components/Modal';
import { Spinner } from '../components/Spinner';
import { ActionsMenu, ActionMenuItem, ActionMenuDivider } from '../components/ActionsMenu';
import { ExportDropdown } from '../components/ExportDropdown';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateCompanyHeader } from '../utils/exportHelpers';
import { InvoiceGeneratorModal } from '../components/InvoiceGeneratorModal';
import { CustomerDetailView } from '../components/CustomerDetailView';
// FIX: Added missing import for INITIAL_COMPANY_PROFILE from constants
import { INITIAL_COMPANY_PROFILE } from '../constants';

const StatusPill: React.FC<{ status: PaymentStatus, amountPaid: number, totalAmount: number }> = ({ status, amountPaid, totalAmount }) => {
    const statusConfig = {
        'Paid': { text: 'Paid', color: 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-dark-positive/20 dark:text-dark-positive dark:border-none' },
        'Unpaid': { text: 'Unpaid', color: 'bg-rose-50 text-rose-700 border border-rose-100 dark:bg-dark-negative/20 dark:text-dark-negative dark:border-none' },
        'Partially Paid': { text: 'Partial', color: 'bg-amber-50 text-amber-700 border border-amber-100 dark:bg-dark-warning/20 dark:text-dark-warning dark:border-none' }
    };
    const { text, color } = statusConfig[status];

    return (
        <div className={`relative group px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider rounded-full text-center ${color} transition-all cursor-default`}>
            {text}
            {status === 'Partially Paid' && (
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max max-w-xs hidden group-hover:block bg-gray-900 text-white text-[10px] p-2 rounded-lg shadow-xl z-20 border border-none">
                    Paid: {formatCurrency(amountPaid)} / {formatCurrency(totalAmount)}
                </div>
            )}
        </div>
    );
};

const SortIndicator: React.FC<{ sortKey: string; currentSort: { key: string; order: string } }> = ({ sortKey, currentSort }) => {
    if (currentSort.key !== sortKey) return null;
    return <span>{currentSort.order === 'asc' ? ' ▲' : ' ▼'}</span>;
};

interface SalesListViewProps {
    appState: AppStateHook;
    finishedGoods: FinishedGoods;
}

export const SalesListView: React.FC<SalesListViewProps> = ({ appState, finishedGoods }) => {
    const { state, deleteSales, addPaymentToSale } = appState;

    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const [editingSale, setEditingSale] = useState<Sale | null>(null);
    const [selectedSaleForInvoice, setSelectedSaleForInvoice] = useState<Sale | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [paymentFilter, setPaymentFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [viewingCustomer, setViewingCustomer] = useState<string | null>(null);

    const vehicles = state?.vehicles || [];
    const workers = state?.workers || [];
    const sales = state?.sales || [];

    const vehicleMap = useMemo(() => new Map(vehicles.map(v => [v.id, v.vehicleNumber])), [vehicles]);
    const workerMap = useMemo(() => new Map(workers.map(w => [w.id, w.name])), [workers]);

    if (!appState || !state) return null;

    const handleEdit = (sale: Sale) => {
        setEditingSale(sale);
        setIsEditModalOpen(true);
        setActiveMenuId(null);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = async () => {
        if (confirmDeleteId) {
            setIsProcessing(true);
            await deleteSales([confirmDeleteId]);
            setConfirmDeleteId(null);
            setIsProcessing(false);
        }
    };

    const handleGenerateInvoice = (sale: Sale) => {
        setSelectedSaleForInvoice(sale);
        setIsInvoiceModalOpen(true);
    };

    const filteredAndSortedSales = useMemo(() => {
        let items = sales.filter(s => {
            const particulars = s.particulars || '';
            const billNo = s.billNo || '';
            const searchLower = searchTerm.toLowerCase();
            const searchMatch = !searchTerm || 
                particulars.toLowerCase().includes(searchLower) || 
                billNo.toLowerCase().includes(searchLower);
            const dateMatch = (!startDate || s.date >= startDate) && (!endDate || s.date <= endDate);
            const paymentStatusMatch =
                paymentFilter === 'All' ||
                (paymentFilter === 'Paid' && s.paymentStatus === 'Paid') ||
                (paymentFilter === 'Pending' && (s.paymentStatus === 'Partially Paid' || s.paymentStatus === 'Unpaid'));
            return searchMatch && dateMatch && paymentStatusMatch;
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'billNo':
                    return sort.order === 'asc' ? (a.billNo || '').localeCompare(b.billNo || '') : (b.billNo || '').localeCompare(a.billNo || '');
                case 'date':
                    valA = new Date(a.date).getTime();
                    valB = new Date(b.date).getTime();
                    break;
                case 'amount':
                    valA = a.amount || 0;
                    valB = b.amount || 0;
                    break;
                case 'bricksSold':
                    valA = a.bricksSold || 0;
                    valB = b.bricksSold || 0;
                    break;
                default:
                    return 0;
            }
            return sort.order === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
        });
    }, [sales, searchTerm, sort, startDate, endDate, paymentFilter]);

    const getExportData = (selectedOnly: boolean) => {
        const dataToExport = selectedOnly
            ? sales.filter(s => selectedIds.includes(s.id))
            : filteredAndSortedSales;

        return dataToExport.map(s => {
            const payments = s.payments || [];
            const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
            return [
                s.billNo || '',
                formatDate(s.date),
                s.particulars || '',
                s.bricksSold || 'N/A',
                s.pricePerBrick || 'N/A',
                '0%', 
                s.amount || 0,
                totalPaid,
                (s.amount || 0) - totalPaid,
                s.labourType || 'Nil',
                s.pieceRate || 0,
                (s.assignedWorkers || []).map(w => w.worker_name).join(', ') || 'None',
                vehicleMap.get(s.vehicleId || '') || 'N/A',
                workerMap.get(s.driverId || '') || 'N/A'
            ];
        });
    };

    const handleExportAction = (format: 'xlsx' | 'pdf' | 'csv', config: any) => {
        const data = config.getData();
        if (data.length === 0) {
            toast('No data to export.', 'warning');
            return;
        }
        const dateString = new Date().toISOString().split('T')[0];
        const fileName = `${config.fileNamePrefix}_${dateString}.${format}`;
        const currentProfile = state.settings?.companyProfile || INITIAL_COMPANY_PROFILE;
        const headerInfo = generateCompanyHeader(config.reportTitle, currentProfile, config.filters);
        
        try {
            if (format === 'xlsx') exportToXlsx(config.reportTitle, config.headers, data, fileName, headerInfo.excel);
            else if (format === 'csv') exportToCsv(fileName, config.headers, data, headerInfo.csv);
            else if (format === 'pdf') exportToPdf(config.reportTitle, config.headers, data, fileName, currentProfile, headerInfo.pdf);
            toast(`Exported as ${format.toUpperCase()} successfully!`, 'success');
        } catch (error) {
            console.error(error);
            toast('Export failed.', 'error');
        }
    };

    const salesExportConfig = {
        getData: () => getExportData(false),
        headers: ['Bill No', 'Date', 'Customer', 'Qty', 'Rate', 'Tax %', 'Total', 'Paid', 'Balance', 'Labour', 'Piece Rate', 'Workers', 'Vehicle', 'Driver'],
        fileNamePrefix: "Sales_Report",
        reportTitle: "Sales History",
        filters: {
            Search: searchTerm || 'None',
            Payment: paymentFilter,
            'Date Range': startDate ? `${startDate} to ${endDate || 'Now'}` : 'All'
        }
    };

    const selectedExportConfig = {
        getData: () => getExportData(true),
        headers: ['Bill No', 'Date', 'Customer', 'Qty', 'Rate', 'Tax %', 'Total', 'Paid', 'Balance', 'Labour', 'Piece Rate', 'Workers', 'Vehicle', 'Driver'],
        fileNamePrefix: "Selected_Sales",
        reportTitle: `Selected Sales (${selectedIds.length})`
    };

    const handleClearSelection = () => { setSelectedIds([]); setIsAllSelected(false); };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
            if (isAllSelected && newSelection.length < filteredAndSortedSales.length) {
                setIsAllSelected(false);
            }
            return newSelection;
        });
    };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedSales.map(p => p.id));
            setIsAllSelected(false);
        } else handleClearSelection();
    };

    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        await deleteSales(selectedIds);
        handleClearSelection();
        setIsConfirmModalOpen(false);
        setIsProcessing(false);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary dark:text-dark-text-primary h-10 transition-all placeholder:text-gray-400";
    const controlButtonClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-lg px-3 py-2 text-gray-700 dark:text-dark-text-secondary hover:border-gray-300 dark:hover:border-gray-600 transition-all h-10 cursor-pointer font-medium appearance-none shadow-sm";
    const primaryButtonClasses = "bg-primary text-white font-bold uppercase tracking-widest text-[10px] py-2 px-6 rounded-lg hover:bg-primary-hover shadow-md hover:shadow-lg transition-all h-10 min-w-[140px] flex-1 sm:flex-none flex items-center justify-center gap-2";

    return (
        <>
            <Card 
                title="Sales Ledger"
                actions={
                    <div className="flex gap-2 w-full sm:w-auto">
                        <ExportDropdown 
                            onExportExcel={() => handleExportAction('xlsx', salesExportConfig)}
                            onExportCSV={() => handleExportAction('csv', salesExportConfig)}
                            onExportPDF={() => handleExportAction('pdf', salesExportConfig)}
                        />
                        <button onClick={() => { setEditingSale(null); setIsEditModalOpen(true); }} className={primaryButtonClasses}>+ Add Sale</button>
                    </div>
                }
                contentClassName="p-0"
            >
                <BulkActionsToolbar selectedCount={selectedIds.length} totalCount={filteredAndSortedSales.length} onClearSelection={handleClearSelection} onSelectAll={() => { setSelectedIds(filteredAndSortedSales.map(s => s.id)); setIsAllSelected(true); }} isAllSelected={isAllSelected} isProcessing={isProcessing}>
                    <ExportDropdown 
                        onExportExcel={() => handleExportAction('xlsx', selectedExportConfig)}
                        onExportCSV={() => handleExportAction('csv', selectedExportConfig)}
                        onExportPDF={() => handleExportAction('pdf', selectedExportConfig)}
                    />
                    <button onClick={() => setIsConfirmModalOpen(true)} className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-all h-10"><span className="hidden sm:inline">Delete</span></button>
                </BulkActionsToolbar>

                 <div className="p-4 border-b border-gray-100 dark:border-dark-border grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50/30 dark:bg-transparent">
                    <div className="relative">
                        <input type="search" placeholder="Search customer or bill..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClasses} />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                        </div>
                    </div>
                    <div className="relative">
                        <select value={paymentFilter} onChange={e => setPaymentFilter(e.target.value as any)} className={controlButtonClasses}>
                            <option value="All">All Payment Statuses</option>
                            <option value="Paid">Fully Paid</option>
                            <option value="Pending">Pending Payment</option>
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                            <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                        </div>
                    </div>
                    <div className="relative">
                        <select value={`${sort.key}-${sort.order}`} onChange={e => { const [key, order] = e.target.value.split('-'); setSort({ key: key, order: order as 'asc' | 'desc' }); }} className={controlButtonClasses}>
                            <option value="date-desc">Newest First</option>
                            <option value="date-asc">Oldest First</option>
                            <option value="amount-desc">Highest Amount</option>
                            <option value="amount-asc">Lowest Amount</option>
                            <option value="bricksSold-desc">Bricks Sold (High-Low)</option>
                            <option value="bricksSold-asc">Bricks Sold (Low-High)</option>
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                            <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left min-w-[900px]">
                       <thead className="bg-gray-50/80 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-gray-500 dark:text-dark-text-secondary tracking-widest border-b border-gray-100 dark:border-dark-border">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={selectedIds.length > 0 && selectedIds.length < filteredAndSortedSales.length} checked={filteredAndSortedSales.length > 0 && selectedIds.length === filteredAndSortedSales.length} onChange={handleSelectAllOnPage} /></th>
                                <th className="px-6 py-4">Bill #</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Particulars</th>
                                <th className="px-6 py-4 text-right cursor-pointer hover:text-primary transition-colors group" onClick={() => setSort({ key: 'bricksSold', order: sort.key === 'bricksSold' && sort.order === 'desc' ? 'asc' : 'desc' })}>
                                    <div className="flex items-center justify-end gap-1">
                                        Bricks Sold <SortIndicator sortKey="bricksSold" currentSort={sort}/>
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-right">Amount</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                <th className="px-6 py-4 text-center">Logistics</th>
                                <th className="px-6 py-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-dark-border bg-white dark:bg-transparent">
                            {filteredAndSortedSales.length > 0 ? filteredAndSortedSales.map(s => {
                                const payments = s.payments || [];
                                const assignedWorkers = s.assignedWorkers || [];
                                const amountPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
                                 const menuItems = [
                                    { label: 'Edit', icon: <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>, action: () => handleEdit(s) },
                                    { label: 'Invoice', icon: <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>, action: () => handleGenerateInvoice(s) },
                                    { label: 'Delete', icon: <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>, action: () => handleDelete(s.id), className: 'text-negative' }
                                ];

                                const workerBadge = (s.labourType === 'Crane')
                                    ? <div className="flex items-center justify-center gap-1 text-[10px] px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-900/30 dark:text-rose-300 dark:border-none group relative font-bold cursor-default uppercase tracking-tighter">
                                        Crane
                                        <div className="absolute bottom-full mb-2 w-max max-w-xs hidden group-hover:block bg-gray-900 text-white text-[10px] p-2 rounded-lg shadow-xl z-20 border border-none font-normal">
                                            <p className="font-bold">Crane Delivery</p>
                                            <p className="text-[10px] text-white/60 mt-1 uppercase tracking-tighter">Transport: {vehicleMap.get(s.vehicleId || '') || 'N/A'}</p>
                                            <p className="text-[10px] text-white/60 uppercase tracking-tighter">Driver: {workerMap.get(s.driverId || '') || 'N/A'}</p>
                                        </div>
                                      </div>
                                    : <div className="flex items-center justify-center gap-1 text-[10px] px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:border-none group relative font-bold uppercase tracking-tighter cursor-default">
                                        {assignedWorkers.length || 0} Workers
                                        <div className="absolute bottom-full mb-2 w-max max-w-xs hidden group-hover:block bg-gray-900 text-white text-[10px] p-2 rounded-lg shadow-xl z-20 border border-none font-normal">
                                            <p className="font-bold">{s.labourType || 'Standard'}</p>
                                            <p>Rate: {formatCurrency(s.pieceRate || 0)}</p>
                                            <p className="text-[10px] text-white/60 mt-1 uppercase tracking-tighter">Transport: {vehicleMap.get(s.vehicleId || '') || 'N/A'}</p>
                                            <p className="text-[10px] text-white/60 uppercase tracking-tighter">Driver: {workerMap.get(s.driverId || '') || 'N/A'}</p>
                                            <ul className="list-disc pl-4 mt-1 border-t pt-1 border-white/10">
                                                {assignedWorkers.map(aw => <li key={aw.worker_id}>{aw.worker_name} ({aw.group_name})</li>)}
                                            </ul>
                                        </div>
                                    </div>;

                                return (
                                <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-dark-primary/10 transition-colors group">
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(s.id)} onChange={() => handleSelectOne(s.id)} /></td>
                                    <td className="px-6 py-4 font-mono text-xs text-gray-400 dark:text-dark-text-secondary">{s.billNo || '---'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-dark-text-secondary font-medium">{formatDate(s.date)}</td>
                                    <td className="px-6 py-4 font-bold text-gray-900 dark:text-dark-text-primary cursor-pointer hover:text-primary transition-colors" onClick={() => setViewingCustomer(s.particulars)}>{s.particulars || 'Unnamed Customer'}</td>
                                    <td className="px-6 py-4 text-right font-mono text-gray-900 dark:text-dark-text-primary">{s.bricksSold ? formatNumber(s.bricksSold, 0) : '-'}</td>
                                    <td className="px-6 py-4 text-right font-mono font-bold text-gray-900 dark:text-dark-text-primary">{formatCurrency(s.amount || 0)}</td>
                                    <td className="px-6 py-4 text-center"><StatusPill status={s.paymentStatus || 'Unpaid'} amountPaid={amountPaid} totalAmount={s.amount || 0} /></td>
                                    <td className="px-6 py-4 text-center">{workerBadge}</td>
                                    <td className="px-6 py-4 text-center">
                                        <ActionsMenu items={menuItems} isOpen={activeMenuId === s.id} onToggle={() => setActiveMenuId(activeMenuId === s.id ? null : s.id)} onClose={() => setActiveMenuId(null)} />
                                    </td>
                                </tr>
                            );
                            }) : (
                                <tr>
                                    <td colSpan={9} className="px-6 py-16 text-center">
                                        <div className="flex flex-col items-center justify-center text-gray-400 dark:text-dark-text-secondary/40">
                                            <svg className="w-12 h-12 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
                                            <p className="font-bold italic uppercase tracking-widest text-xs">No sales records available</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {isEditModalOpen && <SalesModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} appState={appState} saleToEdit={editingSale} finishedGoodsStock={finishedGoods.balance}/>}
            {selectedSaleForInvoice && <InvoiceGeneratorModal isOpen={isInvoiceModalOpen} onClose={() => { setIsInvoiceModalOpen(false); setSelectedSaleForInvoice(null); }} sale={selectedSaleForInvoice} appState={appState} />}
            {viewingCustomer && <CustomerDetailView customerName={viewingCustomer} appState={appState} onClose={() => setViewingCustomer(null)} finishedGoodsStock={finishedGoods.balance} />}
            {isConfirmModalOpen && <ConfirmationModal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} onConfirm={handleDeleteSelected} title="Bulk Delete" variant="destructive" confirmText="Delete" isConfirming={isProcessing}><p>Delete {selectedIds.length} items?</p></ConfirmationModal>}
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" isConfirming={isProcessing}><p>Delete this record?</p></ConfirmationModal>}
        </>
    );
};