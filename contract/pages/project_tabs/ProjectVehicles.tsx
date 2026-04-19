import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, VehicleLog, VehicleOwner, VehicleMaster } from '../../types';
import { formatCurrency, formatDate, formatNumber } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { ExportButton, ExportColumn } from '../../components/ExportButton';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { VehicleLogModal } from '../../components/VehicleLogModal';
import { Modal } from '../../../components/Modal';
import { Spinner } from '../../../components/Spinner';

const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;

interface ProjectVehiclesProps {
    project: Project;
    appState: GovAppStateHook;
    onAddLog: () => void;
    onEditLog: (log: VehicleLog) => void;
    filters: { searchTerm: string; dateFilter: {start: string; end: string}; ownerType: 'All' | VehicleOwner; costFilter: {min: string; max: string} };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectVehiclesProps['filters']) => void;
    onSortChange: (sort: ProjectVehiclesProps['sort']) => void;
}

export const ProjectVehicles: React.FC<ProjectVehiclesProps> = ({ project, appState, onAddLog, onEditLog, filters, sort, onFilterChange, onSortChange }) => {
    const { state, deleteVehicleLogs } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isManageVehiclesOpen, setIsManageVehiclesOpen] = useState(false);

    const vendorMap = useMemo(() => new Map(state.vendors.map(v => [v.id, v.vendor_name])), [state.vendors]);

    const projectLogs = useMemo(() => {
        let logs = state.vehicle_logs.filter(log => {
            if (log.project_id !== project.id) return false;
            if (filters.ownerType !== 'All' && log.vehicle_type !== filters.ownerType) return false;
            if (filters.dateFilter.start && log.date < filters.dateFilter.start) return false;
            if (filters.dateFilter.end && log.date > filters.dateFilter.end) return false;
            if (filters.costFilter.min && (log.cost_per_hour || 0) < parseFloat(filters.costFilter.min)) return false;
            if (filters.costFilter.max && (log.cost_per_hour || 0) > parseFloat(filters.costFilter.max)) return false;
            if (filters.searchTerm) {
                const lowerSearch = filters.searchTerm.toLowerCase();
                const vendorName = log.vendor_id ? vendorMap.get(log.vendor_id)?.toLowerCase() : '';
                if (!log.vehicle_name.toLowerCase().includes(lowerSearch) && (!vendorName || !vendorName.includes(lowerSearch))) {
                    return false;
                }
            }
            return true;
        });
        
        return logs.sort((a,b) => {
             switch(sort.key) {
                case 'total_hours': return sort.order === 'asc' ? (a.total_hours || 0) - (b.total_hours || 0) : (b.total_hours || 0) - (a.total_hours || 0);
                case 'total_cost': return sort.order === 'asc' ? a.total_cost - b.total_cost : b.total_cost - a.total_cost;
                default: // date
                    return sort.order === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
        });

    }, [state.vehicle_logs, project.id, filters, sort, vendorMap]);

    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(projectLogs.map(p => p.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deleteVehicleLogs(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectAllAcrossPages = () => {
        setSelectedIds(projectLogs.map(l => l.id));
        setIsAllSelected(true);
    };
    
    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteVehicleLogs([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const clearFilters = () => {
        onFilterChange({ searchTerm: '', dateFilter: { start: '', end: '' }, ownerType: 'All', costFilter: {min: '', max: ''} });
    };

    const handleAddNew = () => {
        onAddLog();
    };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < projectLogs.length;
    const isAllSelectedHeader = projectLogs.length > 0 && selectedIds.length === projectLogs.length;

    const exportColumns: ExportColumn<VehicleLog>[] = [
        { header: 'Date', accessor: l => formatDate(l.date) },
        { header: 'Type', accessor: l => l.vehicle_type },
        { header: 'Vehicle/Company', accessor: l => l.vehicle_type === VehicleOwner.RENTED ? vendorMap.get(l.vendor_id || '') || l.vehicle_name : l.vehicle_name },
        { header: 'Total Hours', accessor: l => l.total_hours || 0 },
        { header: 'Cost/hr (₹)', accessor: l => l.cost_per_hour || 0 },
        { header: 'Total Cost (₹)', accessor: l => l.total_cost },
        { header: 'Advance (₹)', accessor: l => l.advance_paid || 0 },
    ];

    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md whitespace-nowrap";
    const controlClasses = "text-sm font-medium bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition w-full md:w-auto";
    
    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Toolbar */}
            <div className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                 <div className="flex flex-wrap items-center gap-4 w-full md:w-auto flex-1">
                    <input type="search" placeholder="Search vehicles..." value={filters.searchTerm} onChange={e => onFilterChange({...filters, searchTerm: e.target.value})} className={`${controlClasses} flex-grow md:max-w-xs h-[44px]`} />
                    <div className="flex gap-2 w-full md:w-auto">
                        <select value={filters.ownerType} onChange={e => onFilterChange({...filters, ownerType: e.target.value as any})} className={`${controlClasses} h-[44px] flex-1`}>
                            <option value="All">All Types</option>
                            {Object.values(VehicleOwner).map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                        <input type="date" value={filters.dateFilter.start} onChange={e => onFilterChange({...filters, dateFilter: {...filters.dateFilter, start: e.target.value}})} className={`${controlClasses} h-[44px] flex-1`} />
                    </div>
                 </div>
                 <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
                     <button onClick={() => setIsManageVehiclesOpen(true)} className="md:hidden p-2 rounded-lg bg-blue-50 text-blue-600 font-bold text-xs uppercase">Master List</button>
                     <div className="flex gap-2">
                         <ExportButton allData={projectLogs} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`VehicleLogs_${project.name}`} reportTitle="Vehicle Logs" project={project} />
                         <button onClick={handleAddNew} className={primaryButtonClasses + " h-[44px]"}>+ Add Log</button>
                     </div>
                 </div>
            </div>

            <BulkActionsToolbar
                selectedCount={selectedIds.length}
                totalCount={projectLogs.length}
                onClearSelection={handleClearSelection}
                onSelectAll={handleSelectAllAcrossPages}
                isAllSelected={isAllSelected}
            >
                <button
                    onClick={() => setIsConfirmDeleteOpen(true)}
                    className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all h-[44px]"
                >
                    <TrashIcon /> <span className="hidden sm:inline">Delete</span>
                </button>
            </BulkActionsToolbar>

            {/* Desktop Table */}
            <div className="hidden md:block flex-1 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-sm text-left">
                     <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">
                        <tr>
                            <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                            <th className="p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('date')}>Date <SortIndicator sortKey="date" /></th>
                            <th className="p-4">Type</th>
                            <th className="p-4">Vehicle/Company</th>
                            <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('total_hours')}>Total (hrs) <SortIndicator sortKey="total_hours" /></th>
                            <th className="p-4 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => handleSort('total_cost')}>Total Cost (₹) <SortIndicator sortKey="total_cost" /></th>
                            <th className="p-4 text-right">Advance (₹)</th>
                            <th className="p-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {projectLogs.map(log => {
                            const menuItems = [
                                { label: 'Edit', icon: <EditIcon />, action: () => onEditLog(log) },
                                { label: 'Delete Log', icon: <TrashIcon />, action: () => handleDelete(log.id), className: 'text-gov-danger' },
                            ];
                            return (
                                <tr key={log.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(log.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(log.id)} onChange={() => handleSelectOne(log.id)} /></td>
                                    <td className="p-4 whitespace-nowrap text-gray-900 dark:text-white">{formatDate(log.date)}</td>
                                    <td className="p-4"><span className={`text-[10px] uppercase px-1.5 py-0.5 rounded font-bold ${log.vehicle_type === VehicleOwner.OWN ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>{log.vehicle_type}</span></td>
                                    <td className="p-4 font-medium text-gray-900 dark:text-white">{log.vehicle_name}</td>
                                    <td className="p-4 text-right font-mono font-bold text-gray-800 dark:text-gray-200">{formatNumber(log.total_hours || 0, 1)}</td>
                                    <td className="p-4 text-right font-mono font-semibold text-gray-900 dark:text-white">{formatCurrency(log.total_cost)}</td>
                                    <td className="p-4 text-right font-mono text-yellow-600">{log.advance_paid ? formatCurrency(log.advance_paid) : '-'}</td>
                                    <td className="p-4 text-center">
                                        <ActionsMenu items={menuItems} isOpen={activeMenuId === log.id} onToggle={() => setActiveMenuId(activeMenuId === log.id ? null : log.id)} onClose={() => setActiveMenuId(null)} />
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
                </div>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden flex-1 overflow-y-auto space-y-4">
                {projectLogs.map(log => {
                    const isSelected = selectedIds.includes(log.id);
                    return (
                        <div 
                            key={log.id} 
                            onClick={() => handleSelectOne(log.id)}
                            className={`p-4 rounded-2xl border transition-all ${isSelected ? 'border-gov-orange bg-gov-orange/5 ring-1 ring-gov-orange' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-card'}`}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <Checkbox checked={isSelected} onChange={() => handleSelectOne(log.id)} />
                                    </div>
                                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${log.vehicle_type === VehicleOwner.OWN ? 'bg-blue-100 text-blue-800' : 'bg-indigo-100 text-indigo-800'}`}>
                                        {log.vehicle_type}
                                    </span>
                                </div>
                                <span className="text-xs font-bold font-mono text-gray-500">{formatDate(log.date)}</span>
                            </div>
                            
                            <h4 className="font-bold text-gray-900 dark:text-white text-lg leading-tight mb-1">{log.vehicle_name}</h4>
                            <div className="flex justify-between items-center mb-4">
                                <p className="text-sm text-gray-500">{log.total_hours ? `${formatNumber(log.total_hours, 1)} hrs` : 'No hours'}</p>
                                {log.advance_paid && log.advance_paid > 0 ? (
                                    <span className="text-xs bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded font-bold">Adv: {formatCurrency(log.advance_paid)}</span>
                                ) : null}
                            </div>
                            
                            <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-800 pt-3">
                                <div className="text-2xl font-black font-mono text-gov-black dark:text-white">
                                    {formatCurrency(log.total_cost)}
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <ActionsMenu 
                                        items={[
                                            { label: 'Edit', icon: <EditIcon />, action: () => onEditLog(log) },
                                            { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(log.id), className: 'text-gov-danger' }
                                        ]} 
                                        isOpen={activeMenuId === log.id} 
                                        onToggle={() => setActiveMenuId(activeMenuId === log.id ? null : log.id)} 
                                        onClose={() => setActiveMenuId(null)} 
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {projectLogs.length === 0 && (
                <div className="text-center py-12 text-gov-grey dark:text-gray-400">
                    <p className="font-semibold">No vehicle logs found.</p>
                </div>
            )}
        
        {isManageVehiclesOpen && <ManageVehicleMasterModal isOpen={isManageVehiclesOpen} onClose={() => setIsManageVehiclesOpen(false)} appState={appState} />}

        {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete"><p>Delete {selectedIds.length} log(s)?</p></ConfirmationModal>}
        {confirmDeleteId && (
            <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                <p>Are you sure you want to delete this vehicle log?</p>
            </ConfirmationModal>
        )}
        </div>
    );
};

// Internal Manage Modal logic... (rest of file remains same)
interface ManageVehicleMasterModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

const ManageVehicleMasterModal: React.FC<ManageVehicleMasterModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addVehicleMaster, updateVehicleMaster, deleteVehicleMaster } = appState;
    const initialFormState = { name: '', reg_number: '', owner_type: VehicleOwner.OWN, default_cost_per_hour: '' };
    const [formState, setFormState] = useState(initialFormState);
    const [editingVehicle, setEditingVehicle] = useState<VehicleMaster | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.name) return;
        setIsSaving(true);
        setTimeout(() => {
            const vehicleData = {
                name: formState.name,
                reg_number: formState.reg_number,
                owner_type: formState.owner_type,
                default_cost_per_hour: parseFloat(formState.default_cost_per_hour) || 0,
            };
            if (editingVehicle) updateVehicleMaster({ ...editingVehicle, ...vehicleData });
            else addVehicleMaster(vehicleData as any);
            setIsSaving(false);
            setFormState(initialFormState);
            setEditingVehicle(null);
        }, 300);
    };
    
    const handleEdit = (vehicle: VehicleMaster) => {
        setEditingVehicle(vehicle);
        setFormState({ name: vehicle.name, reg_number: vehicle.reg_number, owner_type: vehicle.owner_type, default_cost_per_hour: String(vehicle.default_cost_per_hour) });
    };

    const cancelEdit = () => { setEditingVehicle(null); setFormState(initialFormState); };
    const inputClasses = "w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm h-[44px] focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Manage Vehicles" size="3xl" footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg h-[44px] min-w-[100px]">Done</button>}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full overflow-hidden">
                    <div className="space-y-4">
                        <h3 className="font-semibold text-sm uppercase tracking-wide text-gov-grey">{editingVehicle ? 'Edit Vehicle' : 'Add New'}</h3>
                        <form onSubmit={handleSubmit} className="space-y-3 bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div><label className="text-[10px] font-bold text-gov-grey uppercase mb-1 block">Name / Model</label><input value={formState.name} onChange={e => setFormState(p => ({...p, name: e.target.value}))} className={inputClasses} required /></div>
                            <div><label className="text-[10px] font-bold text-gov-grey uppercase mb-1 block">Reg No / ID</label><input value={formState.reg_number} onChange={e => setFormState(p => ({...p, reg_number: e.target.value}))} className={inputClasses} required /></div>
                            <div className="grid grid-cols-2 gap-3">
                                <div><label className="text-[10px] font-bold text-gov-grey uppercase mb-1 block">Type</label><select value={formState.owner_type} onChange={e => setFormState(p => ({...p, owner_type: e.target.value as VehicleOwner}))} className={inputClasses}><option value={VehicleOwner.OWN}>Own</option><option value={VehicleOwner.RENTED}>Rented</option></select></div>
                                <div><label className="text-[10px] font-bold text-gov-grey uppercase mb-1 block">Cost/Hr</label><input type="number" value={formState.default_cost_per_hour} onChange={e => setFormState(p => ({...p, default_cost_per_hour: e.target.value}))} className={inputClasses} /></div>
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button type="submit" disabled={isSaving} className="w-full bg-gov-orange text-white font-bold h-[44px] rounded-lg shadow-sm">{isSaving ? <Spinner/> : editingVehicle ? 'Update' : 'Add'}</button>
                                {editingVehicle && <button type="button" onClick={cancelEdit} className="w-full bg-gray-200 dark:bg-gray-700 font-bold h-[44px] rounded-lg">Cancel</button>}
                            </div>
                        </form>
                    </div>
                    <div className="flex flex-col overflow-hidden">
                        <h3 className="font-semibold text-sm uppercase tracking-wide text-gov-grey mb-3">Master List</h3>
                        <div className="flex-1 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-xl p-2 space-y-2 bg-gray-50 dark:bg-gray-900/30">
                            {state.vehicle_master.map(v => (
                                <div key={v.id} className="flex justify-between items-center p-3 rounded-xl bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-700 shadow-sm">
                                    <div><p className="font-bold text-sm text-gov-black dark:text-white">{v.name}</p><p className="text-[10px] text-gov-grey">{v.reg_number}</p></div>
                                    <div className="flex gap-1"><button onClick={() => handleEdit(v)} className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-blue-50 text-blue-600 transition-colors"><EditIcon/></button><button onClick={() => setConfirmDeleteId(v.id)} className="p-2 text-red-500 rounded-full bg-red-50 dark:bg-red-900/20"><TrashIcon/></button></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </Modal>
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={() => {deleteVehicleMaster([confirmDeleteId]); setConfirmDeleteId(null);}} title="Confirm Delete" variant="destructive" confirmText="Delete"><p>Delete this vehicle? This action might be blocked if it's in use.</p></ConfirmationModal>}
        </>
    );
};