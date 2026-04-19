import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Plant, EquipmentOwner } from '../types';

interface PlantModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    plantToEdit?: Plant | null;
}

export const PlantModal: React.FC<PlantModalProps> = ({ isOpen, onClose, appState, plantToEdit }) => {
    const isEditMode = !!plantToEdit;
    const { state, addPlant, updatePlant } = appState;

    const [formState, setFormState] = useState({
        name: '',
        code: '',
        type: '',
        owner: EquipmentOwner.COMPANY,
        cost_per_hour: '',
        maintenance_interval_hours: '',
        assigned_project_id: '',
        vendor_id: '',
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (plantToEdit) {
                setFormState({
                    name: plantToEdit.name,
                    code: plantToEdit.code,
                    type: plantToEdit.type,
                    owner: plantToEdit.owner,
                    cost_per_hour: String(plantToEdit.cost_per_hour),
                    maintenance_interval_hours: String(plantToEdit.maintenance_interval_hours),
                    assigned_project_id: plantToEdit.assigned_project_id || '',
                    vendor_id: plantToEdit.vendor_id || '',
                });
            } else {
                setFormState({
                    name: '', code: '', type: '', owner: EquipmentOwner.COMPANY,
                    cost_per_hour: '', maintenance_interval_hours: '', assigned_project_id: '',
                    vendor_id: '',
                });
            }
        }
    }, [plantToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const plantData = {
            name: formState.name,
            code: formState.code,
            type: formState.type,
            owner: formState.owner,
            cost_per_hour: parseFloat(formState.cost_per_hour) || 0,
            maintenance_interval_hours: parseInt(formState.maintenance_interval_hours) || 0,
            last_maintenance_hours: plantToEdit?.last_maintenance_hours || 0,
            assigned_project_id: formState.assigned_project_id || undefined,
            vendor_id: formState.owner === EquipmentOwner.VENDOR ? formState.vendor_id : undefined,
        };

        setTimeout(() => {
            if (isEditMode) {
                updatePlant({ ...plantToEdit!, ...plantData });
            } else {
                addPlant(plantData);
            }
            setIsSaving(false);
            onClose();
        }, 500);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Equipment' : 'Add New Equipment'}
            size="3xl"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                    <button type="submit" form="plant-form" disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity min-w-[120px]">
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Equipment'}
                    </button>
                </>
            }
        >
            <form id="plant-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Equipment Name*</label>
                        <input type="text" name="name" value={formState.name} onChange={handleChange} className={inputClasses} required/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Code/ID*</label>
                        <input type="text" name="code" value={formState.code} onChange={handleChange} className={inputClasses} required/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Type</label>
                        <input type="text" name="type" value={formState.type} onChange={handleChange} placeholder="e.g., JCB, Roller, Paver" className={inputClasses} />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Owner</label>
                        <select name="owner" value={formState.owner} onChange={handleChange} className={inputClasses}>
                            {Object.values(EquipmentOwner).map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                    </div>
                    {formState.owner === EquipmentOwner.VENDOR && (
                         <div>
                            <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Rental Vendor</label>
                            <select name="vendor_id" value={formState.vendor_id} onChange={handleChange} className={inputClasses}>
                                <option value="">-- Select Vendor --</option>
                                {state.vendors.filter(v => v.service_type === 'Equipment Rental').map(v => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}
                            </select>
                        </div>
                    )}
                     <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Default Cost per Hour (₹)</label>
                        <input type="number" name="cost_per_hour" value={formState.cost_per_hour} onChange={handleChange} className={inputClasses} />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Maintenance Interval (hrs)</label>
                        <input type="number" name="maintenance_interval_hours" value={formState.maintenance_interval_hours} onChange={handleChange} className={inputClasses} />
                    </div>
                     <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Assigned Project</label>
                        <select name="assigned_project_id" value={formState.assigned_project_id} onChange={handleChange} className={inputClasses}>
                            <option value="">-- Unassigned --</option>
                            {state.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                </div>
            </form>
        </Modal>
    );
};