import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, MaterialPurchase } from '../../types';
import { formatCurrency, formatDate, formatNumber } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProjectMaterialsProps {
    project: Project;
    appState: GovAppStateHook;
    onAddMaterial: () => void;
    onEditMaterial: (material: MaterialPurchase) => void;
    filters: { searchTerm: string; dateFilter: {start: string; end: string}; supplierFilter: string; materialFilter: string; withVehicleRent: boolean; };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectMaterialsProps['filters']) => void;
    onSortChange: (sort: ProjectMaterialsProps['sort']) => void;
}

export const ProjectMaterials: React.FC<ProjectMaterialsProps> = ({ project, appState, onAddMaterial, onEditMaterial, filters, sort, onFilterChange, onSortChange }) => {
    const { state, deleteMaterialPurchases } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);

    const materialMap = useMemo(() => new Map(state.material_master.map(m => [m.id, m.name])), [state.material_master]);
    const vendorMap = useMemo(() => new Map(state.vendors.map(v => [v.id, v.vendor_name])), [state.vendors]);

    const projectPurchases = useMemo(() => {
        let purchases = state.material_purchases.filter(p => {
            if (p.project_id !== project.id) return false;
            if (filters.supplierFilter !== 'All' && p.supplier_id !== filters.supplierFilter) return false;
            if (filters.materialFilter !== 'All' && p.material_id !== filters.materialFilter) return false;
            if (filters.withVehicleRent && p.vehicle_rent <= 0) return false;
            if (filters.dateFilter.start && p.date < filters.dateFilter.start) return false;
            if (filters.dateFilter.end && p.date > filters.dateFilter.end) return false;
            if (filters.searchTerm) {
                const lowerSearch = filters.searchTerm.toLowerCase();
                const materialName = materialMap.get(p.material_id)?.toLowerCase() || '';
                const supplierName = vendorMap.get(p.supplier_id)?.toLowerCase() || '';
                if (!materialName.includes(lowerSearch) && !supplierName.includes(lowerSearch)) return false;
            }
            return true;
        });

        return purchases.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'supplier':
                    valA = vendorMap.get(a.supplier_id) || '';
                    valB = vendorMap.get(b.supplier_id) || '';
                    return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                case 'total_expenses':
                    return sort.order === 'asc' ? a.total_expenses - b.total_expenses : b.total_expenses - a.total_expenses;
                case 'quantity':
                    return sort.order === 'asc' ? a.quantity - b.quantity : b.quantity - a.quantity;
                default: // date
                    return sort.order === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
        });
    }, [state.material_purchases, project.id, filters, sort, materialMap, vendorMap]);
    
    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(projectPurchases.map(p => p.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deleteMaterialPurchases(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };
    const handleSelectAllAcrossPages = () => {
        setSelectedIds(projectPurchases.map(p => p.id));
        setIsAllSelected(true);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteMaterialPurchases([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < projectPurchases.length;
    const isAllSelectedHeader = projectPurchases.length > 0 && selectedIds.length === projectPurchases.length;

    const exportColumns: ExportColumn<MaterialPurchase>[] = [
        { header: 'Date', accessor: p => formatDate(p.date) },
        { header: 'Material', accessor: p => materialMap.get(p.material_id) || 'N/A' },
        { header: 'Supplier', accessor: p => vendorMap.get(p.supplier_id) || 'N/A' },
        { header: 'Quantity', accessor: p => `${p.quantity} ${p.unit}` },
        { header: 'Price/Unit (₹)', accessor: p => p.price_per_unit },
        { header: 'Total Cost (₹)', accessor: p => p.total_expenses },
    ];

    const controlClasses = "text-sm font-bold bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-2xl px-4 py-3 text-gov-grey dark:text-gray-300 hover:border-gov-orange transition-all w-full md:w-auto h-[48px]";
    
    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Action Toolbar - Mobile Optimized */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <input 
                        type="search" 
                        placeholder="Search materials..." 
                        value={filters.searchTerm} 
                        onChange={e => onFilterChange({...filters, searchTerm: e.target.value})} 
                        className={controlClasses} 
                    />
                    <select value={filters.materialFilter} onChange={e => onFilterChange({...filters, materialFilter: e.target.value})} className={controlClasses}>
                        <option value="All">All Materials</option>
                        {state.material_master.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <input 
                        type="date" 
                        value={filters.dateFilter.start} 
                        onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, start: e.target.value}})} 
                        className={controlClasses} 
                    />
                    <div className="flex gap-2">
                        <ExportButton allData={projectPurchases} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`Materials_${project.name}`} reportTitle="Material Purchases" project={project} />
                        <button onClick={onAddMaterial} className="flex-1 bg-gov-orange text-white font-black py-2 px-4 rounded-2xl hover:opacity-90 transition-all text-sm shadow-md h-[48px]">+ ADD</button>
                    </div>
                </div>
            </div>

            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={projectPurchases.length}
                onClearSelection={handleClearSelection}
                onSelectAll={handleSelectAllAcrossPages}
                isAllSelected={isAllSelected}
            >
                <button
                    onClick={() => setIsConfirmDeleteOpen(true)}
                    className="p-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all h-[48px] w-[48px] flex items-center justify-center"
                >
                    <TrashIcon />
                </button>
            </BulkActionsToolbar>

            {/* Desktop View: Table */}
            <div className="hidden md:block flex-1 bg-white dark:bg-dark-card rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date</th>
                                <th className="p-4">Material</th>
                                <th className="p-4">Supplier</th>
                                <th className="p-4 text-right">Qty</th>
                                <th className="p-4 text-right">Total Cost (₹)</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {projectPurchases.map(purchase => (
                                <tr key={purchase.id} className="hover:bg-gov-orange/5 transition-colors">
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(purchase.id)} onChange={() => handleSelectOne(purchase.id)} /></td>
                                    <td className="p-4 whitespace-nowrap">{formatDate(purchase.date)}</td>
                                    <td className="p-4 font-bold">{materialMap.get(purchase.material_id) || 'N/A'}</td>
                                    <td className="p-4 text-gray-600 dark:text-gray-400">{vendorMap.get(purchase.supplier_id) || 'N/A'}</td>
                                    <td className="p-4 text-right font-mono">{formatNumber(purchase.quantity, 2)} {purchase.unit}</td>
                                    <td className="p-4 text-right font-mono font-black">{formatCurrency(purchase.total_expenses)}</td>
                                    <td className="p-4 text-center">
                                        <ActionsMenu 
                                            items={[
                                                { label: 'Edit', icon: <EditIcon />, action: () => onEditMaterial(purchase) },
                                                { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(purchase.id), className: 'text-gov-danger' }
                                            ]} 
                                            isOpen={activeMenuId === purchase.id} 
                                            onToggle={() => setActiveMenuId(activeMenuId === purchase.id ? null : purchase.id)} 
                                            onClose={() => setActiveMenuId(null)} 
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile View: High-Contrast Card List */}
            <div className="md:hidden flex-1 overflow-y-auto space-y-4 pb-12">
                {projectPurchases.map(purchase => {
                    const isSelected = selectedIds.includes(purchase.id);
                    return (
                        <div 
                            key={purchase.id} 
                            onClick={() => handleSelectOne(purchase.id)}
                            className={`p-5 rounded-[2rem] border transition-all duration-200 active:scale-[0.98] ${isSelected ? 'border-gov-orange bg-gov-orange/5 shadow-xl' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-card'}`}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <Checkbox checked={isSelected} onChange={() => handleSelectOne(purchase.id)} className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-black uppercase bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 px-3 py-1 rounded-full">Material</span>
                                </div>
                                <span className="text-xs font-black text-gray-400 font-mono tracking-tighter">{formatDate(purchase.date)}</span>
                            </div>
                            
                            <h4 className="font-black text-gray-900 dark:text-white text-xl mb-1">{materialMap.get(purchase.material_id) || 'N/A'}</h4>
                            <p className="text-sm text-gray-500 font-bold mb-4 uppercase tracking-tight">{vendorMap.get(purchase.supplier_id) || 'N/A'}</p>
                            
                            <div className="flex justify-between items-end pt-4 border-t border-gray-100 dark:border-gray-800">
                                <div>
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Cost</p>
                                    <div className="text-2xl font-black font-mono text-gov-orange leading-none">
                                        {formatCurrency(purchase.total_expenses)}
                                    </div>
                                    <p className="text-xs font-black text-gray-400 mt-2">{formatNumber(purchase.quantity, 2)} {purchase.unit} @ {formatCurrency(purchase.price_per_unit)}</p>
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <ActionsMenu 
                                        items={[
                                            { label: 'Edit', icon: <EditIcon />, action: () => onEditMaterial(purchase) },
                                            { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(purchase.id), className: 'text-gov-danger' },
                                        ]} 
                                        isOpen={activeMenuId === purchase.id} 
                                        onToggle={() => setActiveMenuId(activeMenuId === purchase.id ? null : purchase.id)} 
                                        onClose={() => setActiveMenuId(null)} 
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {projectPurchases.length === 0 && (
                <div className="text-center py-20 opacity-40">
                    <p className="font-black text-lg">No materials found.</p>
                </div>
            )}

            {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Delete Purchases" variant="destructive" confirmText="Delete"><p>Permanently delete {selectedIds.length} purchase record(s)?</p></ConfirmationModal>}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this material purchase record?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};