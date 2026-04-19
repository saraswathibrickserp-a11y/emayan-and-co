import React, { useState, useMemo } from 'react';
import { Modal } from './Modal';
import { GlobalVendor } from '../types-general';
import { VendorTransaction, VendorLedgerSummary, getVendorTransactions, filterTransactions } from '../utils/vendorLedgerUtils';
import { formatCurrency, formatDate } from '../utils/formatters';
import { generateVendorLedgerPDF, exportVendorLedgerToExcel } from '../utils/vendorExportUtils';
import { toast } from '../utils/toast';
import { ConfirmationModal } from './ConfirmationModal';

interface VendorDetailDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    vendor: GlobalVendor;
    summary: VendorLedgerSummary;
    transactions: VendorTransaction[];
    onDeleteTransaction?: (transaction: VendorTransaction) => Promise<void>;
}

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const ExportIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
);

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
);

export const VendorDetailDrawer: React.FC<VendorDetailDrawerProps> = ({
    isOpen,
    onClose,
    vendor,
    summary,
    transactions,
    onDeleteTransaction,
}) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'documents'>('overview');
    const [filters, setFilters] = useState({
        business: 'all' as 'all' | 'flyash' | 'paver' | 'contract',
        transactionType: 'all' as 'all' | 'purchase' | 'payment',
        dateFrom: '',
        dateTo: '',
    });
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isDeletingTransaction, setIsDeletingTransaction] = useState(false);
    const [transactionToDelete, setTransactionToDelete] = useState<VendorTransaction | null>(null);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

    const filteredTransactions = useMemo(() => {
        return filterTransactions(transactions, {
            business: filters.business === 'all' ? undefined : filters.business,
            transactionType: filters.transactionType === 'all' ? undefined : filters.transactionType,
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
        });
    }, [transactions, filters]);

    const handleExportPDF = () => {
        try {
            setIsExporting(true);
            generateVendorLedgerPDF(vendor, summary, filteredTransactions, {
                from: filters.dateFrom,
                to: filters.dateTo,
            });
            toast('PDF exported successfully!', 'success');
            setShowExportMenu(false);
        } catch (error) {
            console.error('Export error:', error);
            toast('Failed to export PDF. Please try again.', 'error');
        } finally {
            setIsExporting(false);
        }
    };

    const handleExportExcel = () => {
        try {
            setIsExporting(true);
            exportVendorLedgerToExcel(vendor, summary, filteredTransactions, {
                from: filters.dateFrom,
                to: filters.dateTo,
            });
            toast('Excel/CSV exported successfully!', 'success');
            setShowExportMenu(false);
        } catch (error) {
            console.error('Export error:', error);
            toast('Failed to export Excel. Please try again.', 'error');
        } finally {
            setIsExporting(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!transactionToDelete || !onDeleteTransaction) return;
        
        try {
            setIsDeletingTransaction(true);
            await onDeleteTransaction(transactionToDelete);
            toast('Transaction deleted successfully!', 'success');
            setIsDeleteConfirmOpen(false);
            setTransactionToDelete(null);
        } catch (error: any) {
            toast(error?.message || 'Failed to delete transaction', 'error');
        } finally {
            setIsDeletingTransaction(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-sm">
            <div className="absolute inset-0 overflow-y-auto">
                <div className="flex justify-end h-full">
                    {/* Drawer */}
                    <div className="w-full max-w-4xl bg-white dark:bg-dark-card shadow-2xl flex flex-col">
                        {/* Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-primary to-primary-hover dark:from-dark-primary dark:to-dark-primary/80 px-6 py-6 flex justify-between items-center border-b border-border dark:border-white/10 z-10">
                            <div>
                                <h2 className="text-white font-bold text-2xl">{vendor.name}</h2>
                                <p className="text-white/80 text-sm mt-1">Vendor Profile & Transaction History</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="text-white hover:bg-white/20 p-2 rounded-lg transition-all"
                                aria-label="Close"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="border-b border-border dark:border-white/10 bg-gray-50 dark:bg-dark-content-area/30 px-6 flex gap-4">
                            {(['overview', 'transactions', 'documents'] as const).map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`py-3 px-4 font-semibold text-sm transition-all border-b-2 ${
                                        activeTab === tab
                                            ? 'border-primary dark:border-dark-primary text-primary dark:text-dark-primary'
                                            : 'border-transparent text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-white'
                                    }`}
                                >
                                    {tab === 'overview' && '📊 Overview'}
                                    {tab === 'transactions' && '📝 Transactions'}
                                    {tab === 'documents' && '📄 Documents'}
                                </button>
                            ))}
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {/* OVERVIEW TAB */}
                            {activeTab === 'overview' && (
                                <div className="space-y-6">
                                    {/* Basic Info */}
                                    <div>
                                        <h3 className="font-bold text-text-primary dark:text-white mb-4">Basic Information</h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-gray-50 dark:bg-dark-content-area rounded-lg">
                                                <p className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase">Phone</p>
                                                <p className="text-text-primary dark:text-white font-semibold mt-1">{vendor.phone || 'N/A'}</p>
                                            </div>
                                            <div className="p-4 bg-gray-50 dark:bg-dark-content-area rounded-lg">
                                                <p className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase">Email</p>
                                                <p className="text-text-primary dark:text-white font-semibold mt-1">{vendor.email || 'N/A'}</p>
                                            </div>
                                            <div className="p-4 bg-gray-50 dark:bg-dark-content-area rounded-lg col-span-2">
                                                <p className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase">Address</p>
                                                <p className="text-text-primary dark:text-white font-semibold mt-1">{vendor.address || 'N/A'}</p>
                                            </div>
                                            <div className="p-4 bg-gray-50 dark:bg-dark-content-area rounded-lg">
                                                <p className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase">Created Date</p>
                                                <p className="text-text-primary dark:text-white font-semibold mt-1">{vendor.createdAt ? formatDate(vendor.createdAt) : 'N/A'}</p>
                                            </div>
                                            <div className="p-4 bg-gray-50 dark:bg-dark-content-area rounded-lg">
                                                <p className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase">Last Transaction</p>
                                                <p className="text-text-primary dark:text-white font-semibold mt-1">{summary.lastTransactionDate ? formatDate(summary.lastTransactionDate) : 'N/A'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Financial Summary */}
                                    <div>
                                        <h3 className="font-bold text-text-primary dark:text-white mb-4">Financial Summary</h3>
                                        <div className="grid grid-cols-3 gap-4 mb-6">
                                            <div className="p-5 border border-blue-200 dark:border-blue-900/30 rounded-lg bg-blue-50 dark:bg-blue-900/10">
                                                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase">Total Purchase</p>
                                                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-2">{formatCurrency(summary.totalPurchase)}</p>
                                            </div>
                                            <div className="p-5 border border-green-200 dark:border-green-900/30 rounded-lg bg-green-50 dark:bg-green-900/10">
                                                <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase">Total Paid</p>
                                                <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-2">{formatCurrency(summary.totalPaid)}</p>
                                            </div>
                                            <div className={`p-5 border rounded-lg ${
                                                summary.pending > 0
                                                    ? 'border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10'
                                                    : 'border-green-200 dark:border-green-900/30 bg-green-50 dark:bg-green-900/10'
                                            }`}>
                                                <p className={`text-xs font-semibold uppercase ${
                                                    summary.pending > 0
                                                        ? 'text-red-600 dark:text-red-400'
                                                        : 'text-green-600 dark:text-green-400'
                                                }`}>Pending Amount</p>
                                                <p className={`text-2xl font-bold mt-2 ${
                                                    summary.pending > 0
                                                        ? 'text-red-900 dark:text-red-100'
                                                        : 'text-green-900 dark:text-green-100'
                                                }`}>{formatCurrency(summary.pending)}</p>
                                            </div>
                                        </div>

                                        {/* Business Breakdown */}
                                        <div className="border border-border dark:border-white/10 rounded-lg overflow-hidden">
                                            <table className="w-full text-sm">
                                                <thead className="bg-gray-100 dark:bg-dark-content-area/50">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left font-semibold text-text-primary dark:text-white">Business</th>
                                                        <th className="px-4 py-3 text-right font-semibold text-text-primary dark:text-white">Purchases</th>
                                                        <th className="px-4 py-3 text-right font-semibold text-text-primary dark:text-white">Payments</th>
                                                        <th className="px-4 py-3 text-right font-semibold text-text-primary dark:text-white">Pending</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {(['flyash', 'paver', 'contract'] as const).map(business => (
                                                        <tr key={business} className="border-t border-border dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5">
                                                            <td className="px-4 py-3 font-medium text-text-primary dark:text-white capitalize">{business}</td>
                                                            <td className="px-4 py-3 text-right text-text-primary dark:text-white">{formatCurrency(summary.businessBreakdown[business].purchases)}</td>
                                                            <td className="px-4 py-3 text-right text-green-600 dark:text-green-400">{formatCurrency(summary.businessBreakdown[business].payments)}</td>
                                                            <td className={`px-4 py-3 text-right font-semibold ${
                                                                summary.businessBreakdown[business].pending > 0
                                                                    ? 'text-red-600 dark:text-red-400'
                                                                    : 'text-green-600 dark:text-green-400'
                                                            }`}>{formatCurrency(summary.businessBreakdown[business].pending)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TRANSACTIONS TAB */}
                            {activeTab === 'transactions' && (
                                <div className="space-y-6">
                                    {/* Filters */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <select
                                            value={filters.business}
                                            onChange={e => setFilters({ ...filters, business: e.target.value as any })}
                                            className="text-sm border border-border dark:border-white/10 rounded-lg px-3 py-2 dark:bg-dark-content-area dark:text-white"
                                        >
                                            <option value="all">All Businesses</option>
                                            <option value="flyash">Flyash</option>
                                            <option value="paver">Paver</option>
                                            <option value="contract">Contract</option>
                                        </select>

                                        <select
                                            value={filters.transactionType}
                                            onChange={e => setFilters({ ...filters, transactionType: e.target.value as any })}
                                            className="text-sm border border-border dark:border-white/10 rounded-lg px-3 py-2 dark:bg-dark-content-area dark:text-white"
                                        >
                                            <option value="all">All Transactions</option>
                                            <option value="purchase">Purchases</option>
                                            <option value="payment">Payments</option>
                                        </select>

                                        <input
                                            type="date"
                                            value={filters.dateFrom}
                                            onChange={e => setFilters({ ...filters, dateFrom: e.target.value })}
                                            placeholder="From Date"
                                            className="text-sm border border-border dark:border-white/10 rounded-lg px-3 py-2 dark:bg-dark-content-area dark:text-white"
                                        />

                                        <input
                                            type="date"
                                            value={filters.dateTo}
                                            onChange={e => setFilters({ ...filters, dateTo: e.target.value })}
                                            placeholder="To Date"
                                            className="text-sm border border-border dark:border-white/10 rounded-lg px-3 py-2 dark:bg-dark-content-area dark:text-white"
                                        />
                                    </div>

                                    {/* Transactions Table */}
                                    {filteredTransactions.length > 0 ? (
                                        <div className="border border-border dark:border-white/10 rounded-lg overflow-hidden">
                                            <table className="w-full text-sm">
                                                <thead className="bg-gray-100 dark:bg-dark-content-area/50">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left font-semibold text-text-primary dark:text-white">Date</th>
                                                        <th className="px-4 py-3 text-left font-semibold text-text-primary dark:text-white">Type</th>
                                                        <th className="px-4 py-3 text-left font-semibold text-text-primary dark:text-white">Business</th>
                                                        <th className="px-4 py-3 text-left font-semibold text-text-primary dark:text-white">Reference</th>
                                                        <th className="px-4 py-3 text-right font-semibold text-text-primary dark:text-white">Debit</th>
                                                        <th className="px-4 py-3 text-right font-semibold text-text-primary dark:text-white">Credit</th>
                                                        <th className="px-4 py-3 text-right font-semibold text-text-primary dark:text-white">Balance</th>
                                                        {onDeleteTransaction && <th className="px-4 py-3 text-center font-semibold text-text-primary dark:text-white">Action</th>}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {filteredTransactions.map(t => (
                                                        <tr key={t.id} className="border-t border-border dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5">
                                                            <td className="px-4 py-3 text-text-primary dark:text-white">{formatDate(t.date)}</td>
                                                            <td className="px-4 py-3">
                                                                <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                                                                    t.type === 'purchase'
                                                                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                                                                        : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                                }`}>
                                                                    {t.type === 'purchase' ? 'Purchase' : 'Payment'}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-gray-100 dark:bg-white/10 text-text-primary dark:text-white">
                                                                    {t.business.toUpperCase()}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 text-text-primary dark:text-white">{t.reference}</td>
                                                            <td className="px-4 py-3 text-right text-text-primary dark:text-white">{t.debit > 0 ? formatCurrency(t.debit) : '-'}</td>
                                                            <td className="px-4 py-3 text-right text-green-600 dark:text-green-400">{t.credit > 0 ? formatCurrency(t.credit) : '-'}</td>
                                                            <td className={`px-4 py-3 text-right font-semibold ${
                                                                t.balance > 0
                                                                    ? 'text-red-600 dark:text-red-400'
                                                                    : 'text-green-600 dark:text-green-400'
                                                            }`}>{formatCurrency(t.balance)}</td>
                                                            {onDeleteTransaction && (
                                                                <td className="px-4 py-3 text-center">
                                                                    <button
                                                                        onClick={() => {
                                                                            setTransactionToDelete(t);
                                                                            setIsDeleteConfirmOpen(true);
                                                                        }}
                                                                        className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/20 rounded text-red-600 dark:text-red-400 transition"
                                                                        title="Delete transaction"
                                                                    >
                                                                        <TrashIcon />
                                                                    </button>
                                                                </td>
                                                            )}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 text-text-secondary dark:text-dark-text-secondary">
                                            <p className="font-semibold">No transactions found</p>
                                            <p className="text-sm mt-1">Try adjusting your filters</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* DOCUMENTS TAB */}
                            {activeTab === 'documents' && (
                                <div className="space-y-4">
                                    <div className="text-center py-12 bg-gray-50 dark:bg-dark-content-area rounded-lg">
                                        <p className="font-semibold text-text-primary dark:text-white">📄 Documents Integration</p>
                                        <p className="text-sm mt-1 text-text-secondary dark:text-dark-text-secondary">Invoices, bills, and payment receipts from all businesses will be displayed here</p>
                                        <p className="text-xs mt-4 text-text-secondary dark:text-dark-text-secondary italic">Feature coming in next update</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer with Export Button */}
                        <div className="border-t border-border dark:border-white/10 bg-gradient-to-r from-gray-50 to-white dark:from-dark-content-area dark:to-dark-card px-6 py-5 flex justify-between items-center">
                            <div className="text-sm text-text-secondary dark:text-dark-text-secondary">
                                {filteredTransactions.length} transaction(s)
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={onClose}
                                    className="px-5 py-2 rounded-lg border border-border dark:border-white/10 text-text-primary dark:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-all font-medium"
                                >
                                    Close
                                </button>
                                <div className="relative">
                                    <button
                                        onClick={() => setShowExportMenu(!showExportMenu)}
                                        disabled={isExporting || filteredTransactions.length === 0}
                                        className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover dark:bg-dark-primary dark:hover:bg-dark-primary/90 text-white font-semibold flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isExporting ? (
                                            <>
                                                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                                Exporting...
                                            </>
                                        ) : (
                                            <>
                                                <ExportIcon />
                                                Export Report
                                            </>
                                        )}
                                    </button>
                                    {showExportMenu && (
                                        <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-dark-card border border-border dark:border-white/10 rounded-lg shadow-xl z-10 overflow-hidden">
                                            <div className="px-4 py-2 bg-gray-50 dark:bg-dark-content-area border-b border-border dark:border-white/10">
                                                <p className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase">Export Format</p>
                                            </div>
                                            <button
                                                onClick={handleExportPDF}
                                                disabled={isExporting}
                                                className="w-full text-left px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-sm text-text-primary dark:text-white transition-colors flex items-center gap-3 disabled:opacity-50"
                                            >
                                                <span className="text-lg">📄</span>
                                                <div>
                                                    <div className="font-medium">PDF Report</div>
                                                    <div className="text-xs text-text-secondary dark:text-dark-text-secondary">Professional formatted document</div>
                                                </div>
                                            </button>
                                            <button
                                                onClick={handleExportExcel}
                                                disabled={isExporting}
                                                className="w-full text-left px-4 py-3 hover:bg-green-50 dark:hover:bg-green-900/20 text-sm text-text-primary dark:text-white transition-colors flex items-center gap-3 border-t border-border dark:border-white/10 disabled:opacity-50"
                                            >
                                                <span className="text-lg">📊</span>
                                                <div>
                                                    <div className="font-medium">Excel/CSV</div>
                                                    <div className="text-xs text-text-secondary dark:text-dark-text-secondary">Spreadsheet with calculations</div>
                                                </div>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {isDeleteConfirmOpen && transactionToDelete && (
                <ConfirmationModal
                    isOpen={isDeleteConfirmOpen}
                    title="Delete Transaction"
                    variant="destructive"
                    confirmText="Delete"
                    cancelText="Cancel"
                    isConfirming={isDeletingTransaction}
                    onConfirm={handleConfirmDelete}
                    onClose={() => {
                        setIsDeleteConfirmOpen(false);
                        setTransactionToDelete(null);
                    }}
                >
                    <div className="text-sm text-text-secondary dark:text-dark-text-secondary space-y-2">
                        <p>Are you sure you want to delete this transaction? This action cannot be undone.</p>
                        {transactionToDelete && (
                            <>
                                <p><strong>Date:</strong> {formatDate(transactionToDelete.date)}</p>
                                <p><strong>Type:</strong> {transactionToDelete.type === 'purchase' ? 'Purchase' : 'Payment'}</p>
                                <p><strong>Amount:</strong> {formatCurrency(transactionToDelete.type === 'purchase' ? transactionToDelete.debit : transactionToDelete.credit)}</p>
                            </>
                        )}
                    </div>
                </ConfirmationModal>
            )}
        </div>
    );
};
