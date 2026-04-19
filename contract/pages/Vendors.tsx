
import React, { useState, useMemo } from 'react';
import { Card } from '../../components/Card';
import { GovAppStateHook, Vendor, MaterialPurchase } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';
import { Checkbox } from '../../components/Checkbox';
import { BulkActionsToolbar } from '../../components/BulkActionsToolbar';
import { ActionsMenu } from '../../components/ActionsMenu';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { VendorModal } from '../components/VendorModal';
import { VENDOR_SERVICE_TYPES } from '../constants';
import { ImportModal, ImportColumn } from '../../components/ImportModal';
import { toast } from '../../utils/toast';
import { Modal } from '../../components/Modal';
import { useCountUp } from '../../hooks/useCountUp';
import { ExportButton, ExportColumn } from '../components/ExportButton';
import { useGlobalVendors } from '../../hooks/useGlobalVendors';
import { GlobalVendor } from '../../types-general';

// Icons
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ImportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M5 12l7 7 7-7"/></svg>;
const ExportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>;


export const Vendors: React.FC<{ appState: GovAppStateHook }> = ({ appState }) => {
    const { state } = appState;
    const { vendors, addVendor, updateVendor, deleteVendor } = useGlobalVendors();
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<GlobalVendor | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [viewingVendorId, setViewingVendorId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'name', order: 'asc' });
    
    const vendorSummaries = useMemo(() => {
        const summaries = new Map<string, { totalPurchases: number }>();
        vendors.forEach(v => {
            summaries.set(v.id, { totalPurchases: 0 });
        });
        state.material_purchases.forEach(p => {
            if (p.supplier_id && summaries.has(p.supplier_id)) {
                const summary = summaries.get(p.supplier_id)!;
                summary.totalPurchases += p.total_expenses;
            }
        });
        return summaries;
    }, [vendors, state.material_purchases]);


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
                case 'totalPurchases':
                    const summaryA = vendorSummaries.get(a.id) || { totalPurchases: 0 };
                    const summaryB = vendorSummaries.get(b.id) || { totalPurchases: 0 };
                    valA = summaryA.totalPurchases;
                    valB = summaryB.totalPurchases;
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
        { key: 'vendor_name', label: 'Vendor Name' },
        { key: 'contact_person', label: 'Contact Person' },
        { key: 'phone_number', label: 'Phone' },
        { key: 'email', label: 'Email' },
        { key: 'address', label: 'Address' },
        { key: 'service_type', label: 'Service Type' },
        { key: 'gst_number', label: 'GST Number' },
    ];
    const sampleImportData = [['Ash Suppliers Inc.', 'Ramesh', '9876543210', 'contact@ashinc.com', '123 Industrial Area, Delhi', 'Material Supplier', '33ABCDE1234F1Z5']];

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
    const handleAddNew = () => { setEditingVendor(null); setIsModalOpen(true); };
    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        setTimeout(async () => {
            // Delete vendors one by one
            for (const vendorId of selectedIds) {
                await deleteVendor(vendorId);
            }
            handleClearSelection();
            setIsConfirmModalOpen(false);
            setIsProcessing(false);
        }, 300);
    };

    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md";
    const secondaryButtonClasses = "bg-white/50 dark:bg-black/20 border border-gray-300 dark:border-gray-700 text-gov-grey dark:text-gray-300 font-semibold py-2 px-4 rounded-lg hover:bg-gray-100/80 dark:hover:bg-gray-800/50 transition-all duration-300 text-sm shadow-sm flex items-center gap-2";
    const controlButtonClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition";
    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredAndSortedVendors.length;
    const isHeaderChecked = filteredAndSortedVendors.length > 0 && selectedIds.length === filteredAndSortedVendors.length;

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
                        onClick={() => setIsConfirmModalOpen(true)}
                        className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold uppercase transition-all"
                        title="Delete selected vendors"
                    >
                        <TrashIcon />
                        <span className="hidden sm:inline">Delete</span>
                    </button>
                </BulkActionsToolbar>

                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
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
                            <option value="totalPurchases-desc">Sort by Total Purchases (High-Low)</option>
                            <option value="totalPurchases-asc">Sort by Total Purchases (Low-High)</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50">
                            <tr>
                                <th scope="col" className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isHeaderChecked} onChange={handleSelectAllOnPage} aria-label="Select all vendors" /></th>
                                <th scope="col" className="px-6 py-3 font-semibold">Vendor</th>
                                <th scope="col" className="px-6 py-3 font-semibold text-right">Total Purchases (₹)</th>
                                <th scope="col" className="px-6 py-3 text-center font-semibold">Actions</th>
                            </tr>
                        </thead>
                         <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredAndSortedVendors.map(v => {
                                const summary = vendorSummaries.get(v.id) || { totalPurchases: 0 };
                                return (
                                <tr key={v.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors duration-200 ${selectedIds.includes(v.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4">
                                        <Checkbox checked={selectedIds.includes(v.id)} onChange={() => handleSelectOne(v.id)} aria-label={`Select vendor ${v.name}`} />
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="font-medium">{v.name}</div>
                                        <div className="text-xs text-gov-grey dark:text-gray-400">{v.contactPerson || v.phone}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono">{formatCurrency(summary.totalPurchases)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <button onClick={() => setViewingVendorId(v.id)} className="font-semibold text-gov-orange hover:underline">
                                            View Ledger
                                        </button>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>

                {filteredAndSortedVendors.length === 0 && (
                    <div className="text-center py-8 text-gov-grey dark:text-gray-400">
                        <p className="font-semibold">No vendors found.</p>
                        <p className="text-sm">Try adjusting your filters or search terms.</p>
                    </div>
                )}
            </Card>

            {viewingVendorId && (
                <GovVendorLedgerView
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

// Local component for GovSite Vendor Ledger
const GovVendorLedgerView: React.FC<{ vendorId: string; appState: GovAppStateHook; onClose: () => void; }> = ({ vendorId, appState, onClose }) => {
    const { state } = appState;
    
    const vendor = useMemo(() => state.vendors.find(v => v.id === vendorId), [state.vendors, vendorId]);
    const materialMap = useMemo(() => new Map(state.material_master.map(m => [m.id, m.name])), [state.material_master]);
    const transactions = useMemo(() => {
        if (!vendor) return [];
        return state.material_purchases
            .filter(p => p.supplier_id === vendorId)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [state.material_purchases, vendorId, vendor]);

    const totalPurchases = useMemo(() => transactions.reduce((sum, t) => sum + t.total_expenses, 0), [transactions]);

    if (!vendor) return null;

    return (
        <Modal isOpen={true} onClose={onClose} title={`Vendor Ledger: ${vendor.vendor_name}`} size="4xl"
            footer={<button onClick={onClose} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg">Close</button>}
        >
            <div className="space-y-4">
                <div className="p-4 bg-gray-100 dark:bg-gray-800/50 rounded-lg flex justify-between items-center">
                    <span className="font-semibold">Total Purchases from this Vendor:</span>
                    <span className="font-bold font-mono text-lg">{formatCurrency(totalPurchases)}</span>
                </div>
                <div className="max-h-[50vh] overflow-y-auto border rounded-lg">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800/30 sticky top-0">
                            <tr>
                                <th className="p-3 text-left">Date</th>
                                <th className="p-3 text-left">Material</th>
                                <th className="p-3 text-right">Quantity</th>
                                <th className="p-3 text-right">Total Cost (₹)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {transactions.length > 0 ? transactions.map(t => (
                                <tr key={t.id} className="even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors">
                                    <td className="p-3">{formatDate(t.date)}</td>
                                    <td className="p-3">{materialMap.get(t.material_id) || 'N/A'}</td>
                                    <td className="p-3 text-right font-mono">{formatNumber(t.quantity, 2)} {t.unit}</td>
                                    <td className="p-3 text-right font-mono">{formatCurrency(t.total_expenses)}</td>
                                </tr>
                            )) : (
                                <tr><td colSpan={4} className="text-center p-8 text-gov-grey">No purchases from this vendor yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </Modal>
    );
};
