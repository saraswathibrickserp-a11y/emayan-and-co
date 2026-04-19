
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, VehicleOwner, VehicleMaster, VehicleLog } from '../types';
import { formatCurrency, formatNumber, getYesterdayDateString } from '../utils/formatters';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { motion, AnimatePresence } from 'framer-motion';
import { useKeyboardEntry } from '../hooks/useKeyboardEntry';
import { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';

// Icons
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const SettingsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>;

interface VehicleLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    logToEdit?: VehicleLog | null;
}

type TempVehicleLog = {
    tempId: string;
    vehicleId: string;
    vehicleName: string;
    vehicleType: VehicleOwner;
    rentAmount: number;
    hours: number;
    totalCost: number;
    notes: string;
};

export const VehicleLogModal: React.FC<VehicleLogModalProps> = ({ isOpen, onClose, appState, project, logToEdit }) => {
    const { state, addVehicleLogs, updateVehicleLog } = appState;
    const [date, setDate] = useState('');
    const [tempLogs, setTempLogs] = useState<TempVehicleLog[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [isManageVehiclesOpen, setIsManageVehiclesOpen] = useState(false);

    const isEditMode = !!logToEdit;

    const containerRef = useRef<HTMLDivElement>(null);
    const vehicleSelectRef = useRef<HTMLSelectElement>(null);

    // Form Inputs
    const [vehicleId, setVehicleId] = useState('');
    const [rentAmount, setRentAmount] = useState('');
    const [hours, setHours] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (logToEdit) {
                setDate(logToEdit.date);
                setVehicleId(logToEdit.vehicle_id || '');
                setRentAmount(String(logToEdit.total_cost || ''));
                setHours(String(logToEdit.total_hours || ''));
                setNotes(logToEdit.notes || '');
                setTempLogs([]);
            } else {
                setDate(getYesterdayDateString());
                setTempLogs([]);
                resetForm();
            }
            // Focus on vehicle select after open
            setTimeout(() => vehicleSelectRef.current?.focus(), 100);
        }
    }, [isOpen, logToEdit]);

    const resetForm = () => {
        setVehicleId('');
        setRentAmount('');
        setHours('');
        setNotes('');
    };

    const handleAddEntry = () => {
        if (!vehicleId) return;
        const vehicle = state.vehicle_master.find(v => v.id === vehicleId);
        if (!vehicle) return;

        const cost = parseFloat(rentAmount) || 0;
        
        const newLog: TempVehicleLog = {
            tempId: `temp_${Date.now()}`,
            vehicleId: vehicle.id,
            vehicleName: vehicle.name,
            vehicleType: vehicle.owner_type,
            rentAmount: cost,
            hours: parseFloat(hours) || 0,
            totalCost: cost, 
            notes: notes.trim()
        };

        setTempLogs(prev => [...prev, newLog]);
        resetForm();
        vehicleSelectRef.current?.focus();
    };

    const handleRemoveEntry = (item: TempVehicleLog) => {
        setTempLogs(prev => prev.filter(l => l.tempId !== item.tempId));
    };
    
    const handleDuplicateEntry = (item: TempVehicleLog) => {
        setVehicleId(item.vehicleId);
        setRentAmount(String(item.rentAmount));
        setHours(String(item.hours));
        setNotes(item.notes);
        vehicleSelectRef.current?.focus();
    };
    
    const handleEditEntry = (item: TempVehicleLog) => {
        handleRemoveEntry(item);
        handleDuplicateEntry(item);
    };

    const handleSaveAll = () => {
        if (isEditMode && logToEdit) {
            if (!vehicleId) return;
            const vehicle = state.vehicle_master.find(v => v.id === vehicleId);
            if (!vehicle) return;

            setIsSaving(true);
            const cost = parseFloat(rentAmount) || 0;
            const updatedLog: VehicleLog = {
                ...logToEdit,
                vehicle_id: vehicle.id,
                vehicle_type: vehicle.owner_type,
                vehicle_name: vehicle.name,
                date: date,
                total_hours: parseFloat(hours) || 0,
                total_cost: cost,
                notes: notes.trim()
            };

            setTimeout(() => {
                updateVehicleLog(updatedLog);
                setIsSaving(false);
                onClose();
            }, 500);
            return;
        }

        if (tempLogs.length === 0) return;
        setIsSaving(true);

        const logsToSave = tempLogs.map(log => ({
            project_id: project.id,
            vehicle_id: log.vehicleId,
            vehicle_type: log.vehicleType,
            vehicle_name: log.vehicleName,
            date: date,
            start_reading: 0,
            end_reading: 0,
            total_hours: log.hours,
            cost_per_hour: 0,
            total_cost: log.totalCost,
            advance_paid: 0,
            notes: log.notes
        }));

        setTimeout(() => {
            addVehicleLogs(logsToSave);
            setIsSaving(false);
            onClose();
        }, 500);
    };
    
    useKeyboardEntry(containerRef, {
        onAdd: handleAddEntry,
        onSubmit: handleSaveAll,
        onClose,
        onDelete: handleRemoveEntry,
        onDuplicate: handleDuplicateEntry,
        onEdit: handleEditEntry,
        listItems: tempLogs
    });

    const sessionTotal = tempLogs.reduce((sum, log) => sum + log.totalCost, 0);
    const inputClasses = "w-full bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gov-orange/50 focus:bg-gov-orange/5 transition-all";
    const labelClasses = "block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="New Vehicle Log" fullScreen footer={<></>}>
                <div ref={containerRef} className="flex flex-col h-full relative pt-2 max-w-[1400px] mx-auto">
                    <KeyboardShortcutsHelp className="absolute top-0 right-0 z-10" />
                    
                    {/* HEADER & GRID FORM */}
                    <div className="px-4 pt-1 pb-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20 rounded-xl">
                        <div className="grid grid-cols-12 gap-3 mb-3">
                            {/* Row 1: Date & Vehicle */}
                            <div className="col-span-3">
                                <label className={labelClasses}>Date</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} />
                            </div>
                            <div className="col-span-9">
                                <label className={labelClasses}>Select Vehicle</label>
                                <div className="flex gap-2">
                                    <div className="relative flex-grow">
                                        <select 
                                            ref={vehicleSelectRef}
                                            value={vehicleId} 
                                            onChange={e => setVehicleId(e.target.value)} 
                                            className={inputClasses}
                                        >
                                            <option value="">-- Select Vehicle --</option>
                                            {state.vehicle_master.map(v => (
                                                <option key={v.id} value={v.id}>{v.name} ({v.owner_type}) - {v.reg_number}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button 
                                        onClick={() => setIsManageVehiclesOpen(true)}
                                        className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gov-grey dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center gap-1 text-[10px] font-bold uppercase flex-shrink-0"
                                        title="Manage Vehicles"
                                    >
                                        <SettingsIcon /> Manage
                                    </button>
                                </div>
                            </div>

                            {/* Row 2: Inputs */}
                            <div className="col-span-3">
                                <label className={labelClasses}>Total Cost (₹)</label>
                                <input 
                                    type="number" 
                                    value={rentAmount} 
                                    onChange={e => setRentAmount(e.target.value)} 
                                    placeholder="0.00" 
                                    className={`${inputClasses} font-bold text-gov-orange`}
                                />
                            </div>
                            <div className="col-span-3">
                                <label className={labelClasses}>Hours <span className="text-gray-400 font-normal lowercase">(optional)</span></label>
                                <input 
                                    type="number" 
                                    value={hours} 
                                    onChange={e => setHours(e.target.value)} 
                                    placeholder="0" 
                                    className={inputClasses}
                                />
                            </div>
                            <div className="col-span-6">
                                <label className={labelClasses}>Notes</label>
                                <input 
                                    type="text" 
                                    value={notes} 
                                    onChange={e => setNotes(e.target.value)} 
                                    placeholder="Description of work..." 
                                    className={inputClasses}
                                />
                            </div>
                        </div>

                        {/* Add Button Row */}
                        {!isEditMode && (
                            <div className="flex justify-end items-center pt-2 border-t border-gray-200 dark:border-gray-700/50 mt-2">
                                <div className="mr-4 text-xs text-gov-grey dark:text-gray-400">
                                    Entry Cost: <span className="font-bold text-gov-black dark:text-white font-mono">{formatCurrency(parseFloat(rentAmount) || 0)}</span>
                                </div>
                                <button 
                                    onClick={handleAddEntry} 
                                    disabled={!vehicleId}
                                    className="bg-gov-black dark:bg-white text-white dark:text-black font-bold py-1.5 px-6 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-sm text-sm"
                                >
                                    <PlusIcon className="w-4 h-4" /> Add Entry <span className="text-[10px] font-normal opacity-70 ml-1">(Ctrl+Enter)</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* LIST SECTION (Compact Table) */}
                    {!isEditMode && (
                        <div className="flex-1 overflow-hidden flex flex-col bg-white dark:bg-dark-card mt-3 rounded-xl border border-gray-100 dark:border-gray-800">
                            <div className="px-4 py-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                                <h3 className="text-[10px] font-bold text-gov-grey uppercase tracking-wider">Entries for {date}</h3>
                                <span className="text-[10px] font-bold bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full text-gov-black dark:text-gray-300">{tempLogs.length} items</span>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-0">
                                <table className="w-full text-left text-sm border-collapse">
                                    <thead className="bg-gray-50 dark:bg-gray-800/50 text-[10px] text-gov-grey uppercase sticky top-0 z-10">
                                        <tr>
                                            <th className="px-4 py-2 font-bold border-b dark:border-gray-700">Vehicle</th>
                                            <th className="px-4 py-2 font-bold border-b dark:border-gray-700">Cost (₹)</th>
                                            <th className="px-4 py-2 font-bold border-b dark:border-gray-700">Hours</th>
                                            <th className="px-4 py-2 font-bold border-b dark:border-gray-700 w-1/3">Notes</th>
                                            <th className="px-4 py-2 font-bold border-b dark:border-gray-700 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {tempLogs.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-8 text-center text-gov-grey dark:text-gray-500 text-xs">
                                                    No entries added yet. Fill the form above to add a vehicle log.
                                                </td>
                                            </tr>
                                        ) : (
                                            tempLogs.map((log, idx) => (
                                                <tr 
                                                    key={log.tempId} 
                                                    data-list-index={idx}
                                                    tabIndex={0}
                                                    className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 focus:bg-gov-orange/10 focus:outline-none transition-colors cursor-pointer"
                                                >
                                                    <td className="px-4 py-2 font-medium text-gov-black dark:text-white text-xs">
                                                        {log.vehicleName}
                                                        <span className={`ml-2 text-[9px] uppercase px-1 py-0.5 rounded font-bold ${log.vehicleType === 'Own' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{log.vehicleType}</span>
                                                    </td>
                                                    <td className="px-4 py-2 font-mono text-xs font-bold">{formatCurrency(log.totalCost)}</td>
                                                    <td className="px-4 py-2 text-xs">{log.hours || '-'}</td>
                                                    <td className="px-4 py-2 text-gov-grey truncate max-w-xs text-xs">{log.notes || '-'}</td>
                                                    <td className="px-4 py-2 text-right">
                                                        <button onClick={(e) => { e.stopPropagation(); handleRemoveEntry(log); }} tabIndex={-1} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                                                            <TrashIcon />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* STICKY FOOTER */}
                    <div className="p-4 bg-white dark:bg-dark-card border-t border-gray-200 dark:border-gray-800 flex items-center justify-between shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] rounded-b-2xl mt-auto">
                        <div>
                            <p className="text-[10px] text-gov-grey uppercase font-bold">Total Cost</p>
                            <p className="text-2xl font-mono font-bold text-gov-orange">{formatCurrency(isEditMode ? (parseFloat(rentAmount) || 0) : sessionTotal)}</p>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={onClose} className="px-6 py-2 font-semibold text-gov-grey dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-sm">
                                Cancel
                            </button>
                            <button 
                                onClick={handleSaveAll} 
                                disabled={isSaving || (!isEditMode && tempLogs.length === 0) || (isEditMode && !vehicleId)}
                                className="px-8 py-2 bg-gov-orange text-white font-bold rounded-lg shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
                            >
                                {isSaving ? <Spinner className="w-4 h-4 text-white" /> : (isEditMode ? 'Update Log' : 'Save Logs')}
                            </button>
                        </div>
                    </div>
                </div>
            </Modal>

            {isManageVehiclesOpen && (
                <ManageVehicleMasterModal
                    isOpen={isManageVehiclesOpen}
                    onClose={() => setIsManageVehiclesOpen(false)}
                    appState={appState}
                />
            )}
        </>
    );
};

interface ManageVehicleMasterModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

const ManageVehicleMasterModal: React.FC<ManageVehicleMasterModalProps> = ({ isOpen, onClose, appState }) => {
    // ... existing ManageVehicleMasterModal logic unchanged ...
    const { state, addVehicleMaster, updateVehicleMaster, deleteVehicleMaster } = appState;

    const initialFormState = {
        name: '',
        reg_number: '',
        owner_type: VehicleOwner.OWN,
        default_cost_per_hour: '',
    };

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

            if (editingVehicle) {
                updateVehicleMaster({ ...editingVehicle, ...vehicleData });
            } else {
                addVehicleMaster(vehicleData as any);
            }
            setIsSaving(false);
            setFormState(initialFormState);
            setEditingVehicle(null);
        }, 300);
    };
    
    const handleEdit = (vehicle: VehicleMaster) => {
        setEditingVehicle(vehicle);
        setFormState({
            name: vehicle.name,
            reg_number: vehicle.reg_number,
            owner_type: vehicle.owner_type,
            default_cost_per_hour: String(vehicle.default_cost_per_hour),
        });
    };

    const cancelEdit = () => {
        setEditingVehicle(null);
        setFormState(initialFormState);
    };

    const inputClasses = "w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gov-orange/50";
    const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Manage Vehicles List" size="3xl"
                footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[50vh]">
                    {/* Form Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-sm uppercase tracking-wide text-gov-grey">{editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}</h3>
                        <form onSubmit={handleSubmit} className="space-y-3 bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                            <div><label className="text-xs font-bold text-gov-grey uppercase mb-1 block">Name / Model</label><input value={formState.name} onChange={e => setFormState(p => ({...p, name: e.target.value}))} className={inputClasses} required placeholder="e.g., JCB 3DX"/></div>
                            <div><label className="text-xs font-bold text-gov-grey uppercase mb-1 block">Registration / ID</label><input value={formState.reg_number} onChange={e => setFormState(p => ({...p, reg_number: e.target.value}))} className={inputClasses} required placeholder="e.g., TN-59-AB-1234"/></div>
                            
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-bold text-gov-grey uppercase mb-1 block">Type</label>
                                    <select value={formState.owner_type} onChange={e => setFormState(p => ({...p, owner_type: e.target.value as VehicleOwner}))} className={inputClasses}>
                                        <option value={VehicleOwner.OWN}>Own</option>
                                        <option value={VehicleOwner.RENTED}>Rented</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gov-grey uppercase mb-1 block">Cost/Hr (Ref)</label>
                                    <input type="number" value={formState.default_cost_per_hour} onChange={e => setFormState(p => ({...p, default_cost_per_hour: e.target.value}))} className={inputClasses} placeholder="0"/>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button type="submit" disabled={isSaving} className="w-full bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg shadow-sm hover:opacity-90 transition-opacity">{isSaving ? <Spinner/> : editingVehicle ? 'Update' : 'Add Vehicle'}</button>
                                {editingVehicle && <button type="button" onClick={cancelEdit} className="w-full bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>}
                            </div>
                        </form>
                    </div>
                    {/* List Section */}
                    <div className="flex flex-col">
                        <h3 className="font-semibold text-sm uppercase tracking-wide text-gov-grey mb-3">Master List ({state.vehicle_master.length})</h3>
                        <div className="flex-1 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-xl p-2 space-y-2 bg-gray-50 dark:bg-gray-900/30">
                            {state.vehicle_master.length === 0 && <p className="text-center text-gov-grey py-8">No vehicles found.</p>}
                            {[...state.vehicle_master].sort((a,b) => (a.name || '').localeCompare(b.name || '')).map(vehicle => (
                                <div key={vehicle.id} className="flex justify-between items-center p-3 rounded-lg bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="font-bold text-sm text-gov-black dark:text-white">{vehicle.name}</p>
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${vehicle.owner_type === VehicleOwner.OWN ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{vehicle.owner_type}</span>
                                        </div>
                                        <p className="text-xs text-gov-grey">{vehicle.reg_number}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => handleEdit(vehicle)} className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"><EditIcon/></button>
                                        <button onClick={() => setConfirmDeleteId(vehicle.id)} className="p-2 text-red-500 rounded-full bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"><TrashIcon/></button>
                                    </div>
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
