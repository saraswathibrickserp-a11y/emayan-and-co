
import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, Vendor, GovPage } from '../../types';
import { formatDate, formatCurrency, formatNumber } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { VendorModal } from '../../components/VendorModal';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { ProjectLinkVendorModal } from '../../components/ProjectLinkVendorModal';
import { VENDOR_SERVICE_TYPES } from '../../constants';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { Modal } from '../../../components/Modal';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const UnlinkIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18.5 14.5-4-4 4-4"/><path d="m11.5 14.5-4-4 4-4"/><path d="M14 11h-1"/><path d="M8 11H7"/></svg>;

interface ProjectVendorsProps {
    project: Project;
    appState: GovAppStateHook;
    setActivePage: (page: GovPage) => void;
    filters: { searchTerm: string; serviceFilter: string; };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectVendorsProps['filters']) => void;
    onSortChange: (sort: ProjectVendorsProps['sort']) => void;
}

export const ProjectVendors: React.FC<ProjectVendorsProps> = ({ project, appState, setActivePage, filters, sort, onFilterChange, onSortChange }) => {
    const { state, unlinkVendorFromProject } = appState;
    
    const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [isConfirmUnlinkOpen, setIsConfirmUnlinkOpen] = useState<string | null>(null);

    const linkedVendors = useMemo(() => {
        // Safe access to vendor_ids
        const linked = (project.vendor_ids || [])
            .map(id => state.vendors.find(v => v.id === id))
            .filter((v): v is Vendor => !!v);

        let filtered = linked.filter(v => {
            const searchMatch = !filters.searchTerm || v.vendor_name.toLowerCase().includes(filters.searchTerm.toLowerCase());
            const serviceMatch = filters.serviceFilter === 'All' || v.service_type === filters.serviceFilter;
            return searchMatch && serviceMatch;
        });

        return filtered.sort((a,b) => {
            const valA = a.vendor_name || '';
            const valB = b.vendor_name || '';
            return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        });

    }, [project.vendor_ids, state.vendors, filters, sort]);

    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleEdit = (vendor: Vendor) => {
        setEditingVendor(vendor);
        setIsEditModalOpen(true);
        setActiveMenuId(null);
    };

    const handleUnlink = (vendorId: string) => {
        unlinkVendorFromProject(project.id, vendorId);
        setIsConfirmUnlinkOpen(null);
    };
    
    const exportColumns: ExportColumn<Vendor>[] = [
        { header: 'Vendor Name', accessor: v => v.vendor_name },
        { header: 'Contact Person', accessor: v => v.contact_person || '' },
        { header: 'Phone', accessor: v => v.phone_number || '' },
        { header: 'Email', accessor: v => v.email || '' },
        { header: 'Service Type', accessor: v => v.service_type || '' },
        { header: 'GST Number', accessor: v => v.gst_number || '' },
    ];

    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";
    const controlClasses = "text-sm font-medium bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";
    
    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Action Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto flex-1">
                    <input type="search" placeholder="Search vendors..." value={filters.searchTerm} onChange={e => onFilterChange({...filters, searchTerm: e.target.value})} className={`${controlClasses} flex-grow md:max-w-xs`} />
                    <select value={filters.serviceFilter} onChange={e => onFilterChange({...filters, serviceFilter: e.target.value})} className={controlClasses}>
                        <option value="All">All Services</option>
                        {VENDOR_SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                 <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    <button onClick={() => setActivePage('Vendors')} className="text-sm bg-gray-100 dark:bg-gray-800 text-gov-grey dark:text-gray-300 font-semibold py-2 px-3 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors whitespace-nowrap">
                        Manage Master List
                    </button>
                    <ExportButton allData={linkedVendors} dataIdKey="id" columns={exportColumns} fileNamePrefix={`Vendors_${project.name}`} reportTitle="Project Vendors" />
                    <button onClick={() => setIsLinkModalOpen(true)} className={primaryButtonClasses}>+ Add / Link Vendor</button>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('vendor_name')}>Vendor Name <SortIndicator sortKey="vendor_name" /></th>
                                <th className="p-4">Contact</th>
                                <th className="p-4">Service</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {linkedVendors.map(v => {
                                const menuItems = [
                                    { label: 'Edit Master Record', icon: <EditIcon />, action: () => handleEdit(v) },
                                    { type: 'divider' as const },
                                    { label: 'Unlink from Project', icon: <UnlinkIcon />, action: () => setIsConfirmUnlinkOpen(v.id), className: 'text-gov-danger' },
                                ];
                                return (
                                    <tr key={v.id} className="even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors">
                                        <td className="p-4 font-medium text-gray-900 dark:text-white">{v.vendor_name}</td>
                                        <td className="p-4">
                                            <p className="text-gray-900 dark:text-white">{v.contact_person || '-'}</p>
                                            <p className="text-xs text-gov-grey font-mono">{v.phone_number}</p>
                                        </td>
                                        <td className="p-4 text-gray-700 dark:text-gray-300">{v.service_type}</td>
                                        <td className="p-4 text-center"><ActionsMenu items={menuItems} isOpen={activeMenuId === v.id} onToggle={() => setActiveMenuId(activeMenuId === v.id ? null : v.id)} onClose={() => setActiveMenuId(null)} /></td>
                                    </tr>
                                )
                            })}
                            {linkedVendors.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="text-center py-12 text-gov-grey dark:text-gray-400">
                                        <p className="font-semibold">No vendors linked to this project.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isLinkModalOpen && (
                <ProjectLinkVendorModal isOpen={isLinkModalOpen} onClose={() => setIsLinkModalOpen(false)} appState={appState} project={project} />
            )}
            {isEditModalOpen && editingVendor && (
                <VendorModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} appState={appState} vendorToEdit={editingVendor} />
            )}
            {isConfirmUnlinkOpen && (
                <ConfirmationModal isOpen={!!isConfirmUnlinkOpen} onClose={() => setIsConfirmUnlinkOpen(null)} onConfirm={() => handleUnlink(isConfirmUnlinkOpen)} title="Confirm Unlink" variant="destructive" confirmText="Unlink">
                    <p>Are you sure you want to unlink this vendor from the project? This will not delete the vendor from the master list.</p>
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
