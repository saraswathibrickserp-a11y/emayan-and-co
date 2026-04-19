import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Plant, EquipmentOwner } from '../types';
import { ConfirmationModal } from '../../components/ConfirmationModal';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ManagePlantModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

export const ManagePlantModal: React.FC<ManagePlantModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addPlant, updatePlant, deletePlant } = appState;

    const initialFormState = {
        name: '',
        code: '',
        type: '',
        owner: EquipmentOwner.COMPANY,
        vendor_id: '',
        cost_per_hour: '',
        maintenance_interval_hours: '',
    };

    const [formState, setFormState] = useState(initialFormState);
    const [editingPlant, setEditingPlant] = useState<Plant | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.name || !formState.code) return;
        setIsSaving(true);
        setTimeout(() => {
            const plantData = {
                name: formState.name,
                code: formState.code,
                type: formState.type,
                owner: formState.owner,
                cost_per_hour: parseFloat(formState.cost_per_hour) || 0,
                maintenance_interval_hours: parseInt(formState.maintenance_interval_hours) || 0,
                vendor_id: formState.owner === EquipmentOwner.VENDOR ? formState.vendor_id : undefined,
                last_maintenance_hours: editingPlant?.last_maintenance_hours || 0,
            };

            if (editingPlant) {
                updatePlant({ ...editingPlant, ...plantData });
            } else {
                addPlant(plantData as any);
            }
            setIsSaving(false);
            setFormState(initialFormState);
            setEditingPlant(null);
        }, 300);
    };
    
    const handleEdit = (plant: Plant) => {
        setEditingPlant(plant);
        setFormState({
            name: plant.name,
            code: plant.code,
            type: plant.type,
            owner: plant.owner,
            vendor_id: plant.vendor_id || '',
            cost_per_hour: String(plant.cost_per_hour),
            maintenance_interval_hours: String(plant.maintenance_interval_hours),
        });
    };

    const cancelEdit = () => {
        setEditingPlant(null);
        setFormState(initialFormState);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Manage Equipment" size="4xl"
                footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[60vh]">
                    {/* Form Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold">{editingPlant ? 'Edit Equipment' : 'Add New Equipment'}</h3>
                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div><label>Name*</label><input value={formState.name} onChange={e => setFormState(p => ({...p, name: e.target.value}))} className={inputClasses} required/></div>
                                <div><label>Code/ID*</label><input value={formState.code} onChange={e => setFormState(p => ({...p, code: e.target.value}))} className={inputClasses} required/></div>
                            </div>
                            <div><label>Type</label><input value={formState.type} onChange={e => setFormState(p => ({...p, type: e.target.value}))} placeholder="e.g., Backhoe Loader" className={inputClasses}/></div>
                            <div className="grid grid-cols-2 gap-3">
                                <div><label>Owner</label><select value={formState.owner} onChange={e => setFormState(p => ({...p, owner: e.target.value as EquipmentOwner}))} className={inputClasses}>{Object.values(EquipmentOwner).map(s => <option key={s}>{s}</option>)}</select></div>
                                {formState.owner === EquipmentOwner.VENDOR && (
                                     <div>
                                        <label>Rental Vendor</label>
                                        <select value={formState.vendor_id} onChange={e => setFormState(p => ({...p, vendor_id: e.target.value}))} className={inputClasses}>
                                            <option value="">-- Select --</option>
                                            {state.vendors.filter(v => v.service_type === 'Equipment Rental').map(v => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}
                                        </select>
                                    </div>
                                )}
                            </div>
                             <div className="grid grid-cols-2 gap-3">
                                <div><label>Cost/Hour (₹)</label><input type="number" value={formState.cost_per_hour} onChange={e => setFormState(p => ({...p, cost_per_hour: e.target.value}))} className={inputClasses}/></div>
                                <div><label>Maint. Interval (hrs)</label><input type="number" value={formState.maintenance_interval_hours} onChange={e => setFormState(p => ({...p, maintenance_interval_hours: e.target.value}))} className={inputClasses}/></div>
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button type="submit" disabled={isSaving} className="w-full bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[100px]">{isSaving ? <Spinner/> : editingPlant ? 'Save Changes' : 'Add'}</button>
                                {editingPlant && <button type="button" onClick={cancelEdit} className="w-full bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>}
                            </div>
                        </form>
                    </div>
                    {/* List Section */}
                    <div className="overflow-y-auto border rounded-lg p-2">
                        {state.plant.map(plant => (
                            <div key={plant.id} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50">
                                <div>
                                    <p className="font-medium">{plant.name} ({plant.code})</p>
                                    <p className="text-xs text-gov-grey">{plant.type} - {plant.owner}</p>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => handleEdit(plant)} className="p-1.5 rounded-full hover:bg-gov-orange/10"><EditIcon/></button>
                                    <button onClick={() => setConfirmDeleteId(plant.id)} className="p-1.5 text-red-500 rounded-full hover:bg-red-500/10"><TrashIcon/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Modal>
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={() => {deletePlant([confirmDeleteId]); setConfirmDeleteId(null);}} title="Confirm Delete" variant="destructive" confirmText="Delete"><p>Delete this equipment? This will also delete all associated logs.</p></ConfirmationModal>}
        </>
    );
};