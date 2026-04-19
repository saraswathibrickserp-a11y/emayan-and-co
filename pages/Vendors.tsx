import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Card } from '../components/Card';
import { AppStateHook, Vendor } from '../types';
import { VendorModal } from '../components/VendorModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { Checkbox } from '../components/Checkbox';
import { BulkActionsToolbar } from '../components/BulkActionsToolbar';
import { ActionsMenu, ActionMenuItem, ActionMenuDivider } from '../components/ActionsMenu';
import { ExportModal } from '../components/ExportModal';
import { formatCurrency } from '../utils/formatters';
import { VendorLedgerView } from '../components/VendorLedgerView';
import { ImportModal, ImportColumn } from '../components/ImportModal';
import { toast } from '../utils/toast';
import { useGlobalVendors } from '../hooks/useGlobalVendors';
import { GlobalVendor } from '../types-general';
import { Spinner } from '../components/Spinner';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ExportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>;
const ImportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M5 12l7 7 7-7"/></svg>;


export const Vendors: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state } = appState;
    const { vendors, addVendor, updateVendor, deleteVendor } = useGlobalVendors();
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<GlobalVendor | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [viewingVendorId, setViewingVendorId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'name', order: 'asc' });
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    
    const vendorSummaries = useMemo(() => {
        const summaries = new Map<string, { totalPurchases: number; totalPaid: number; openingBalance: number }>();
        vendors.forEach(v => {
            summaries.set(v.id, { totalPurchases: 0, totalPaid: 0, openingBalance: v.openingBalance || 0 });
        });
        if (!state) return summaries;
        state.purchases.forEach(p => {
            if (p.vendorId && summaries.has(p.vendorId)) {
                const summary = summaries.get(p.vendorId)!;
                summary.totalPurchases += p.amount;

                // Include purchase-specific payments
                p.payments.forEach(pm => {
                    summary.totalPaid += pm.amount;
                });
            }
        });
        state.vendorPayments.forEach(p => {
            if (summaries.has(p.vendorId)) {
                const summary = summaries.get(p.vendorId)!;
                summary.totalPaid += p.amount;
            }
        });
        return summaries;
    }, [vendors, state?.purchases, state?.vendorPayments]);


    const filteredAndSortedVendors = useMemo(() => {
        let items = vendors.filter(v => {
            const searchLower = searchTerm.toLowerCase();
            if (!searchLower) return true;
            return (
                (v.name || '').toLowerCase().includes(searchLower) ||
                (v.contactPerson && v.contactPerson.toLowerCase().includes(searchLower)) ||
                (v.email && v.email.toLowerCase().includes(searchLower))
            );
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'balance':
                    const summaryA = vendorSummaries.get(a.id) || { totalPurchases: 0, totalPaid: 0, openingBalance: 0 };
                    const summaryB = vendorSummaries.get(b.id) || { totalPurchases: 0, totalPaid: 0, openingBalance: 0 };
                    valA = summaryA.openingBalance + summaryA.totalPurchases - summaryA.totalPaid;
                    valB = summaryB.openingBalance + summaryB.totalPurchases - summaryB.totalPaid;
                    break;
                case 'name':
                default:
                    valA = a.name || '';
                    valB = b.name || '';
                    return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            }
            if (typeof valA === 'number' && typeof valB === 'number') {
                return sort.order === 'asc' ? valA - valB : valB - valA;
            }
            return 0;
        });
    }, [vendors, searchTerm, sort, vendorSummaries]);
    
    const getSelectedVendorsExportData = () => {
        return vendors
            .filter(v => selectedIds.includes(v.id))
            .map(v => [v.name, v.contactPerson || '', v.phone || '', v.email || '', v.address || '', v.openingBalance || 0]);
    };
    
    const handleImport = (data: any[]) => {
        const findKey = (row: any, keys: string[]) => {
            for (const key of keys) {
                const rowKey = Object.keys(row).find(k => k.toLowerCase().trim() === key.toLowerCase().trim());
                if (rowKey) return row[rowKey];
            }
            return null;
        };
        const vendorsToImport = data.map(row => ({
            name: findKey(row, ['Name', 'Vendor Name']),
            contactPerson: findKey(row, ['Contact Person', 'Contact']),
            phone: findKey(row, ['Phone', 'Contact Number']),
            email: findKey(row, ['Email']),
            address: findKey(row, ['Address']),
            openingBalance: parseFloat(findKey(row, ['Opening Balance', 'Balance', 'Payable'])) || 0,
        }));
        
        // Import vendors one by one
        vendorsToImport.forEach(vendor => {
            if (vendor.name) {
                addVendor(vendor);
            }
        });
        
        return vendorsToImport.length;
    };

    const importColumns: ImportColumn[] = [
        { key: 'name', label: 'Name' },
        { key: 'contactPerson', label: 'Contact Person' },
        { key: 'phone', label: 'Phone' },
        { key: 'email', label: 'Email' },
        { key: 'address', label: 'Address' },
        { key: 'openingBalance', label: 'Opening Balance' },
    ];
    const sampleImportData = [['Ash Suppliers Inc.', 'Ramesh', '9876543210', 'contact@ashinc.com', '123 Industrial Area, Delhi', 5000]];

    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedVendors.map(v => v.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };

    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredAndSortedVendors.map(v => v.id));
        setIsAllSelected(true);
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

    const handleAddNew = () => {
        setEditingVendor(null);
        setIsModalOpen(true);
    };

    const handleEdit = (vendor: Vendor) => {
        setEditingVendor(vendor);
        setIsModalOpen(true);
    };

    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        await new Promise(res => setTimeout(res, 300));
        
        // Delete vendors one by one
        for (const vendorId of selectedIds) {
            await deleteVendor(vendorId);
        }
        
        handleClearSelection();
        setIsConfirmModalOpen(false);
        setIsProcessing(false);
    };

    const primaryButtonClasses = "bg-primary text-white font-bold uppercase tracking-widest py-2 px-4 rounded-lg hover:bg-primary-hover transition-all duration-300 text-sm shadow-md h-10 flex items-center justify-center";
    const secondaryButtonClasses = "bg-white dark:bg-dark-card border border-border dark:border-dark-border text-text-muted dark:text-dark-text-primary font-bold uppercase tracking-widest py-2 px-4 rounded-lg hover:bg-gray-50 transition-all duration-300 text-sm shadow-sm flex items-center gap-2 h-10";
    const controlButtonClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 text-text-muted dark:text-dark-text-secondary hover:border-gray-400 dark:hover:border-gray-500 transition h-10 font-medium";
    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:text-dark-text-primary h-10 transition-all";

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredAndSortedVendors.length;
    const isHeaderChecked = filteredAndSortedVendors.length > 0 && selectedIds.length === filteredAndSortedVendors.length;

    if (!state) return <Spinner />;

    return (
        <div className="space-y-6">
            <Card
                title="Vendors"
                actions={
                    <div className="flex items-center gap-2">
                        <button onClick={() => setIsExportModalOpen(true)} className={secondaryButtonClasses} title="Export vendor data">
                            <ExportIcon /> Export
                        </button>
                        <button onClick={() => setIsImportModalOpen(true)} className={secondaryButtonClasses}>
                            <ImportIcon /> Import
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
                    onSelectAll={handleSelectAllAcrossPages}
                    isAllSelected={isAllSelected}
                    isProcessing={isProcessing}
                >
                    <button
                        onClick={() => setIsExportModalOpen(true)}
                        className="p-2 px-3 flex items-center gap-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[10px] font-bold uppercase tracking-widest transition-all"
                        title="Export selected records"
                    >
                        <ExportIcon />
                        <span className="hidden sm:inline">Export</span>
                    </button>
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
                            placeholder="Search name, contact, email..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className={inputClasses}
                        />
                        <select
                            value={`${sort.key}-${sort.order}`}
                            onChange={e => {
                                const [key, order] = e.target.value.split('-');
                                setSort({ key: key, order: order as 'asc' | 'desc' });
                            }}
                            className={controlButtonClasses}
                        >
                            <option value="name-asc">Sort by Name (A-Z)</option>
                            <option value="name-desc">Sort by Name (Z-A)</option>
                            <option value="balance-desc">Sort by Pending Payable (High-Low)</option>
                            <option value="balance-asc">Sort by Pending Payable (Low-High)</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                            <tr>
                                <th scope="col" className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isHeaderChecked} onChange={handleSelectAllOnPage} aria-label="Select all vendors" /></th>
                                <th scope="col" className="px-6 py-4 font-bold">Vendor</th>
                                <th scope="col" className="px-6 py-4 font-bold text-right">Total Purchases (₹)</th>
                                <th scope="col" className="px-6 py-4 font-bold text-right">Total Paid (₹)</th>
                                <th scope="col" className="px-6 py-4 font-bold text-right">Pending Payable (₹)</th>
                                <th scope="col" className="px-6 py-4 text-center font-bold">Actions</th>
                            </tr>
                        </thead>
                         <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                            {filteredAndSortedVendors.map(v => {
                                const summary = vendorSummaries.get(v.id) || { totalPurchases: 0, totalPaid: 0, openingBalance: 0 };
                                const pendingBalance = summary.openingBalance + summary.totalPurchases - summary.totalPaid;
                                return (
                                <tr key={v.id} className={`transition-colors duration-200 ${selectedIds.includes(v.id) ? 'bg-primary/5' : ''} hover:bg-gray-50 dark:hover:bg-dark-primary/10 cursor-pointer`} onClick={() => setViewingVendorId(v.id)}>
                                    <td className="p-4">
                                        <Checkbox checked={selectedIds.includes(v.id)} onChange={(e) => { e.stopPropagation(); handleSelectOne(v.id); }} aria-label={`Select vendor ${v.name}`} />
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="font-bold text-text-primary dark:text-dark-text-primary">{v.name}</div>
                                        <div className="text-[10px] font-bold uppercase tracking-tighter text-text-muted dark:text-dark-text-secondary">{v.contactPerson || v.phone}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-text-muted dark:text-dark-text-secondary">{formatCurrency(summary.totalPurchases)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-positive font-bold">{formatCurrency(summary.totalPaid)}</td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-right font-mono font-bold ${pendingBalance > 0 ? 'text-negative' : 'text-positive'}`}>
                                        {formatCurrency(pendingBalance)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <button onClick={(e) => { e.stopPropagation(); setViewingVendorId(v.id); }} className="text-[10px] font-bold uppercase tracking-widest text-primary dark:text-dark-primary hover:underline">
                                            View Ledger
                                        </button>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>

                {filteredAndSortedVendors.length === 0 && (
                    <div className="text-center py-8 text-text-secondary dark:text-dark-text-secondary">
                        <p className="font-semibold">No vendors found.</p>
                        <p className="text-sm">Try adjusting your filters or search terms.</p>
                    </div>
                )}
            </Card>

            {viewingVendorId && (
                <VendorLedgerView
                    vendorId={viewingVendorId}
                    onClose={() => setViewingVendorId(null)}
                    appState={appState}
                />
            )}

            {isModalOpen && (
                <VendorModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    appState={appState}
                    vendorToEdit={editingVendor}
                />
            )}
            {isImportModalOpen && (
                <ImportModal 
                    isOpen={isImportModalOpen}
                    onClose={() => setIsImportModalOpen(false)}
                    onImport={handleImport}
                    entityName="Vendors"
                    columns={importColumns}
                    sampleData={sampleImportData}
                />
            )}
            {isExportModalOpen && (
                <ExportModal
                    isOpen={isExportModalOpen}
                    onClose={() => setIsExportModalOpen(false)}
                    getData={getSelectedVendorsExportData}
                    headers={['Name', 'Contact Person', 'Phone', 'Email', 'Address', 'Opening Balance']}
                    fileNamePrefix="Selected_Vendors"
                    reportTitle={`Selected Vendors (${selectedIds.length})`}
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
                    <p>Are you sure you want to delete {selectedIds.length} vendor(s)? This will unlink them from any associated purchases.</p>
                    <p className="mt-2 font-semibold">This action cannot be undone.</p>
                </ConfirmationModal>
            )}
        </div>
    );
};
