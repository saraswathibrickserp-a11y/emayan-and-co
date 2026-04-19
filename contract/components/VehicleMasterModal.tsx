import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, VehicleMaster, VehicleOwner } from '../types';

interface VehicleMasterModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    vehicleToEdit?: VehicleMaster | null;
}

export const VehicleMasterModal: React.FC<VehicleMasterModalProps> = ({ isOpen, onClose, appState, vehicleToEdit }) => {
    const isEditMode = !!vehicleToEdit;
    const { state, addVehicleMaster, updateVehicleMaster } = appState;

    const [formState, setFormState] = useState({
        name: '',
        reg_number: '',
        owner_type: VehicleOwner.OWN,
        default_cost_per_hour: '',
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (vehicleToEdit) {
                setFormState({
                    name: vehicleToEdit.name,
                    reg_number: vehicleToEdit.reg_number,
                    owner_type: vehicleToEdit.owner_type,
                    default_cost_per_hour: String(vehicleToEdit.default_cost_per_hour),
                });
            } else {
                setFormState({
                    name: '',
                    reg_number: '',
                    owner_type: VehicleOwner.OWN,
                    default_cost_per_hour: '',
                });
            }
        }
    }, [vehicleToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const vehicleData = {
            name: formState.name,
            reg_number: formState.reg_number,
            owner_type: formState.owner_type,
            default_cost_per_hour: parseFloat(formState.default_cost_per_hour) || 0,
        };

        setTimeout(() => {
            if (isEditMode) {
                updateVehicleMaster({ ...vehicleToEdit, ...vehicleData });
            } else {
                addVehicleMaster(vehicleData);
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
            title={isEditMode ? 'Edit Vehicle' : 'Add New Vehicle'}
            size="2xl"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                    <button type="submit" form="vehicle-master-form" disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity min-w-[120px]">
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Vehicle'}
                    </button>
                </>
            }
        >
            <form id="vehicle-master-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Vehicle Name*</label>
                        <input type="text" name="name" value={formState.name} onChange={handleChange} className={inputClasses} required/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Registration Number*</label>
                        <input type="text" name="reg_number" value={formState.reg_number} onChange={handleChange} className={inputClasses} required/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Owner</label>
                        <select name="owner_type" value={formState.owner_type} onChange={handleChange} className={inputClasses}>
                            {Object.values(VehicleOwner).map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gov-grey dark:text-gray-400 mb-1">Default Cost per Hour (₹)</label>
                        <input type="number" name="default_cost_per_hour" value={formState.default_cost_per_hour} onChange={handleChange} className={inputClasses} />
                    </div>
                </div>
            </form>
        </Modal>
    );
};