import React, { useState, useMemo } from 'react';
import { GlobalVendor } from '../types-general';
import { GlobalVendorsHook } from '../hooks/useGlobalVendors';
import { AppStateHook } from '../types';
import { PaverAppStateHook } from '../types-paver';
import { GovAppStateHook } from '../contract/types';
import { Card } from './Card';
import { VendorDetailDrawer } from './VendorDetailDrawer';
import { VendorModal } from './VendorModal';
import { ConfirmationModal } from './ConfirmationModal';
import { ExportModal } from './ExportModal';
import { Checkbox } from './Checkbox';
import { BulkActionsToolbar } from './BulkActionsToolbar';
import { formatCurrency, formatDate } from '../utils/formatters';
import { calculateVendorLedger, getVendorTransactions, VendorLedgerSummary, VendorTransaction } from '../utils/vendorLedgerUtils';
import { toast } from '../utils/toast';

interface GeneralVendorsProps {
    globalVendors: GlobalVendorsHook;
    flyashAppState?: AppStateHook;
    paverAppState?: PaverAppStateHook;
    contractAppState?: GovAppStateHook;
}

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ExportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>;

export const GeneralVendors: React.FC<GeneralVendorsProps> = ({ 
    globalVendors,
    flyashAppState,
    paverAppState,
    contractAppState
}) => {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'name', order: 'asc' });
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<GlobalVendor | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [viewingVendorId, setViewingVendorId] = useState<string | null>(null);
    const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Get app states
    const flyashState = flyashAppState?.state;
    const paverState = paverAppState?.state;
    const contractState = contractAppState?.state;

    // Calculate vendor summaries across all businesses
    const vendorSummaries = useMemo(() => {
        const summaries = new Map<string, {
            totalPurchases: number;
            totalPaid: number;
            lastTransactionDate?: string;
        }>();

        globalVendors.vendors.forEach(v => {
            summaries.set(v.id, { 
                totalPurchases: 0, 
                totalPaid: 0,
                lastTransactionDate: undefined
            });
        });

        // Flyash purchases
        (flyashState?.purchases || []).forEach(p => {
            if (p.vendorId && summaries.has(p.vendorId)) {
                const summary = summaries.get(p.vendorId)!;
                summary.totalPurchases += p.amount;
                if (!summary.lastTransactionDate || new Date(p.date) > new Date(summary.lastTransactionDate)) {
                    summary.lastTransactionDate = p.date;
                }
                
                // Purchase-specific payments
                p.payments?.forEach(pm => {
                    summary.totalPaid += pm.amount;
                    if (!summary.lastTransactionDate || new Date(pm.date) > new Date(summary.lastTransactionDate)) {
                        summary.lastTransactionDate = pm.date;
                    }
                });
            }
        });

        // Flyash vendor payments
        (flyashState?.vendorPayments || []).forEach(p => {
            if (summaries.has(p.vendorId)) {
                const summary = summaries.get(p.vendorId)!;
                summary.totalPaid += p.amount;
                if (!summary.lastTransactionDate || new Date(p.date) > new Date(summary.lastTransactionDate)) {
                    summary.lastTransactionDate = p.date;
                }
            }
        });

        // Paver purchases
        (paverState?.purchases || []).forEach(p => {
            if (p.vendorId && summaries.has(p.vendorId)) {
                const summary = summaries.get(p.vendorId)!;
                summary.totalPurchases += p.amount;
                if (!summary.lastTransactionDate || new Date(p.date) > new Date(summary.lastTransactionDate)) {
                    summary.lastTransactionDate = p.date;
                }
                
                // Purchase-specific payments
                p.payments?.forEach(pm => {
                    summary.totalPaid += pm.amount;
                    if (!summary.lastTransactionDate || new Date(pm.date) > new Date(summary.lastTransactionDate)) {
                        summary.lastTransactionDate = pm.date;
                    }
                });
            }
        });

        // Paver vendor payments
        (paverState?.vendorPayments || []).forEach(p => {
            if (summaries.has(p.vendorId)) {
                const summary = summaries.get(p.vendorId)!;
                summary.totalPaid += p.amount;
                if (!summary.lastTransactionDate || new Date(p.date) > new Date(summary.lastTransactionDate)) {
                    summary.lastTransactionDate = p.date;
                }
            }
        });

        return summaries;
    }, [globalVendors.vendors, flyashState?.purchases, flyashState?.vendorPayments, paverState?.purchases, paverState?.vendorPayments]);

    // Filter and sort vendors
    const filteredAndSortedVendors = useMemo(() => {
        let items = globalVendors.vendors.filter(v => {
            const searchLower = searchTerm.toLowerCase();
            if (!searchLower) return true;
            return (v.name || '').toLowerCase().includes(searchLower) ||
                   (v.phone && v.phone.toLowerCase().includes(searchLower)) ||
                   (v.email && v.email.toLowerCase().includes(searchLower));
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'pending':
                    const summaryA = vendorSummaries.get(a.id);
                    const summaryB = vendorSummaries.get(b.id);
                    valA = (summaryA?.totalPurchases || 0) - (summaryA?.totalPaid || 0);
                    valB = (summaryB?.totalPurchases || 0) - (summaryB?.totalPaid || 0);
                    return sort.order === 'asc' ? valA - valB : valB - valA;
                case 'name':
                default:
                    valA = a.name || '';
                    valB = b.name || '';
                    return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            }
        });
    }, [globalVendors.vendors, searchTerm, sort, vendorSummaries]);

    // Get vendor detail data
    const viewingVendor = useMemo(() => 
        globalVendors.vendors.find(v => v.id === viewingVendorId),
    [globalVendors.vendors, viewingVendorId]);

    const vendorLedgerSummary = useMemo((): VendorLedgerSummary | null => {
        if (!viewingVendor) return null;
        
        return calculateVendorLedger(
            viewingVendor.id,
            flyashState?.purchases,
            flyashState?.vendorPayments,
            paverState?.purchases,
            paverState?.vendorPayments,
            [],  // contract purchases
            []   // contract payments
        );
    }, [viewingVendor, flyashState?.purchases, flyashState?.vendorPayments, paverState?.purchases, paverState?.vendorPayments]);

    const vendorTransactions = useMemo((): VendorTransaction[] => {
        if (!viewingVendor) return [];
        
        return getVendorTransactions(
            viewingVendor.id,
            flyashState?.purchases,
            flyashState?.vendorPayments,
            paverState?.purchases,
            paverState?.vendorPayments,
            [],  // contract purchases
            []   // contract payments
        );
    }, [viewingVendor, flyashState?.purchases, flyashState?.vendorPayments, paverState?.purchases, paverState?.vendorPayments]);

    const handleAddNew = () => {
        setEditingVendor(null);
        setIsModalOpen(true);
    };

    const handleEdit = (vendor: GlobalVendor) => {
        setEditingVendor(vendor);
        setIsModalOpen(true);
    };

    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        await new Promise(res => setTimeout(res, 300));
        
        for (const vendorId of selectedIds) {
            await globalVendors.deleteVendor(vendorId);
        }
        
        setSelectedIds([]);
        setIsAllSelected(false);
        setIsConfirmModalOpen(false);
        setIsProcessing(false);
    };

    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
            if (isAllSelected && newSelection.length < filteredAndSortedVendors.length) {
                setIsAllSelected(false);
            }
            return newSelection;
        });
    };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedVendors.map(v => v.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };

    const handleDeleteTransaction = async (transaction: any) => {
        // Extract the actual transaction ID from the prefixed ID
        const idPrefix = transaction.id.split('-')[0];
        const actualId = transaction.id.substring(idPrefix.length + 1);

        try {
            // Delete based on transaction type and business
            if (transaction.type === 'purchase') {
                if (transaction.business === 'flyash' && flyashAppState) {
                    await flyashAppState.deletePurchases([actualId]);
                } else if (transaction.business === 'paver' && paverAppState) {
                    await paverAppState.deletePurchases([actualId]);
                }
            } else if (transaction.type === 'payment') {
                if (transaction.business === 'flyash' && flyashAppState) {
                    await flyashAppState.deleteVendorPayments([actualId]);
                } else if (transaction.business === 'paver' && paverAppState) {
                    await paverAppState.deleteVendorPayments([actualId]);
                }
            }
            
            toast('Transaction deleted successfully!', 'success');
        } catch (error: any) {
            toast(error?.message || 'Failed to delete transaction', 'error');
            throw error;
        }
    };

    const primaryButtonClasses = "bg-primary text-white font-bold uppercase tracking-widest py-2 px-4 rounded-lg hover:bg-primary-hover transition-all duration-300 text-sm shadow-md h-10 flex items-center justify-center";
    const secondaryButtonClasses = "bg-white dark:bg-dark-card border border-border dark:border-dark-border text-text-muted dark:text-dark-text-primary font-bold uppercase tracking-widest py-2 px-4 rounded-lg hover:bg-gray-50 transition-all duration-300 text-sm shadow-sm flex items-center gap-2 h-10";
    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:text-dark-text-primary h-10 transition-all";
    const controlButtonClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 text-text-muted dark:text-dark-text-secondary hover:border-gray-400 dark:hover:border-gray-500 transition h-10 font-medium";

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredAndSortedVendors.length;
    const isHeaderChecked = filteredAndSortedVendors.length > 0 && selectedIds.length === filteredAndSortedVendors.length;

    return (
        <div className="space-y-6">
            <Card
                title="Unified Vendor Management (All Businesses)"
                actions={
                    <div className="flex items-center gap-2">
                        <button onClick={() => setIsExportModalOpen(true)} className={secondaryButtonClasses} title="Export vendor data">
                            <ExportIcon /> Export
                        </button>
                        <button onClick={handleAddNew} className={primaryButtonClasses}>
                            + Add New Vendor
                        </button>
                    </div>
                }
                contentClassName="p-0"
                className="bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-2xl shadow-sm"
            >
                <BulkActionsToolbar
                    selectedCount={selectedIds.length}
                    totalCount={filteredAndSortedVendors.length}
                    onClearSelection={handleClearSelection}
                    onSelectAll={() => setSelectedIds(filteredAndSortedVendors.map(v => v.id))}
                    isAllSelected={isAllSelected}
                    isProcessing={isProcessing}
                >
                    <button
                        onClick={() => setIsConfirmModalOpen(true)}
                        className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest transition-all"
                        title="Delete selected vendors"
                    >
                        <TrashIcon />
                        <span className="hidden sm:inline">Delete</span>
                    </button>
                </BulkActionsToolbar>

                <div className="p-4 border-b border-border dark:border-dark-border bg-gray-50/30 dark:bg-dark-content-area/20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            type="search"
                            placeholder="Search vendor name, phone, email..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className={inputClasses}
                        />
                        <select
                            value={`${sort.key}-${sort.order}`}
                            onChange={e => {
                                const [key, order] = e.target.value.split('-');
                                setSort({ key, order: order as 'asc' | 'desc' });
                            }}
                            className={controlButtonClasses}
                        >
                            <option value="name-asc">Sort by Name (A-Z)</option>
                            <option value="name-desc">Sort by Name (Z-A)</option>
                            <option value="pending-desc">Sort by Pending Amount (High-Low)</option>
                            <option value="pending-asc">Sort by Pending Amount (Low-High)</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                            <tr>
                                <th scope="col" className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isHeaderChecked} onChange={handleSelectAllOnPage} /></th>
                                <th scope="col" className="px-6 py-4 font-bold">Vendor Name</th>
                                <th scope="col" className="px-6 py-4 font-bold">Phone</th>
                                <th scope="col" className="px-6 py-4 font-bold text-right">Total Purchase (₹)</th>
                                <th scope="col" className="px-6 py-4 font-bold text-right">Total Paid (₹)</th>
                                <th scope="col" className="px-6 py-4 font-bold text-right">Pending Amount (₹)</th>
                                <th scope="col" className="px-6 py-4 font-bold text-center">Last Transaction</th>
                                <th scope="col" className="px-6 py-4 text-center font-bold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                            {filteredAndSortedVendors.map(v => {
                                const summary = vendorSummaries.get(v.id) || { totalPurchases: 0, totalPaid: 0 };
                                const pending = summary.totalPurchases - summary.totalPaid;
                                return (
                                    <tr key={v.id} className={`transition-colors duration-200 ${selectedIds.includes(v.id) ? 'bg-primary/5' : ''} hover:bg-gray-50 dark:hover:bg-dark-primary/10 cursor-pointer`} onClick={() => { setViewingVendorId(v.id); setIsDetailDrawerOpen(true); }}>
                                        <td className="p-4">
                                            <Checkbox checked={selectedIds.includes(v.id)} onChange={(e) => { e.stopPropagation(); handleSelectOne(v.id); }} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="font-bold text-text-primary dark:text-dark-text-primary">{v.name}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-text-muted dark:text-dark-text-secondary">{v.phone || '-'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-text-muted dark:text-dark-text-secondary">{formatCurrency(summary.totalPurchases)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-positive font-bold">{formatCurrency(summary.totalPaid)}</td>
                                        <td className={`px-6 py-4 whitespace-nowrap text-right font-mono font-bold ${pending > 0 ? 'text-negative' : 'text-positive'}`}>
                                            {formatCurrency(pending)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center text-text-muted dark:text-dark-text-secondary text-xs">
                                            {summary.lastTransactionDate ? formatDate(summary.lastTransactionDate) : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleEdit(v); }}
                                                    className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded transition text-blue-600 dark:text-blue-400"
                                                    title="Edit vendor"
                                                >
                                                    <EditIcon />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {filteredAndSortedVendors.length === 0 && (
                        <div className="p-8 text-center text-text-secondary dark:text-dark-text-secondary">
                            <p className="font-semibold">No vendors found</p>
                            <p className="text-sm mt-1">
                                {globalVendors.vendors.length === 0 ? 'Add your first vendor to get started.' : 'Try adjusting your search filters.'}
                            </p>
                        </div>
                    )}
                </div>
            </Card>

            {/* Modals */}
            {isModalOpen && (
                <VendorModal
                    isOpen={isModalOpen}
                    onClose={() => { setIsModalOpen(false); setEditingVendor(null); }}
                    vendor={editingVendor || undefined}
                    onSave={async (vendor) => {
                        if (editingVendor) {
                            await globalVendors.updateVendor(editingVendor.id, vendor);
                        } else {
                            await globalVendors.addVendor(vendor);
                        }
                        setIsModalOpen(false);
                        setEditingVendor(null);
                    }}
                />
            )}

            {isDetailDrawerOpen && viewingVendor && vendorLedgerSummary && (
                <VendorDetailDrawer
                    isOpen={isDetailDrawerOpen}
                    onClose={() => { setIsDetailDrawerOpen(false); setViewingVendorId(null); }}
                    vendor={viewingVendor}
                    summary={vendorLedgerSummary}
                    transactions={vendorTransactions}
                    onDeleteTransaction={handleDeleteTransaction}
                />
            )}

            {isConfirmModalOpen && (
                <ConfirmationModal
                    isOpen={isConfirmModalOpen}
                    title="Delete Vendors"
                    message={`Are you sure you want to delete ${selectedIds.length} vendor(s)? This action cannot be undone.`}
                    confirmText="Delete"
                    cancelText="Cancel"
                    isDangerous={true}
                    isProcessing={isProcessing}
                    onConfirm={handleDeleteSelected}
                    onCancel={() => setIsConfirmModalOpen(false)}
                />
            )}

            {isExportModalOpen && (
                <ExportModal
                    isOpen={isExportModalOpen}
                    onClose={() => setIsExportModalOpen(false)}
                    dataSource="vendors"
                    selectedCount={selectedIds.length}
                    totalCount={globalVendors.vendors.length}
                />
            )}
        </div>
    );
};