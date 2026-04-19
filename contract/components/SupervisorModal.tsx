import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Supervisor } from '../types';
import { toast } from '../utils/toast';

interface SupervisorModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    supervisorToEdit?: Supervisor | null;
}

export const SupervisorModal: React.FC<SupervisorModalProps> = ({ isOpen, onClose, appState, supervisorToEdit }) => {
    const isEditMode = !!supervisorToEdit;
    const { addSupervisor, updateSupervisor } = appState;

    const [formState, setFormState] = useState({
        name: '',
        phone: '',
        email: '',
        notes: '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (supervisorToEdit) {
                setFormState({
                    name: supervisorToEdit.name,
                    phone: supervisorToEdit.phone || '',
                    email: supervisorToEdit.email || '',
                    notes: supervisorToEdit.notes || '',
                });
            } else {
                 setFormState({ name: '', phone: '', email: '', notes: '' });
            }
            setErrors({});
        }
    }, [supervisorToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({...prev, [name]: ''}));
    };
    
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formState.name.trim()) newErrors.name = "Supervisor name is required.";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        
        setIsSaving(true);

        const supervisorData = {
            ...formState,
            name: formState.name.trim(),
        };

        setTimeout(() => {
            if (isEditMode) {
                updateSupervisor({ ...supervisorToEdit!, ...supervisorData });
            } else {
                addSupervisor(supervisorData);
            }
            setIsSaving(false);
            onClose();
        }, 500);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";
    const errorInputClasses = "border-red-500 dark:border-red-500 focus:ring-red-500/50";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Supervisor' : 'New Supervisor'}
            size="2xl"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg">Cancel</button>
                    <button type="submit" form="supervisor-form" disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Supervisor'}
                    </button>
                </>
            }
        >
            <form id="supervisor-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Full Name*</label>
                    <input type="text" name="name" value={formState.name} onChange={handleChange} className={`${inputClasses} ${errors.name && errorInputClasses}`} />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Phone</label>
                        <input type="text" name="phone" value={formState.phone} onChange={handleChange} className={inputClasses} />
                    </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">Email</label>
                        <input type="email" name="email" value={formState.email} onChange={handleChange} className={inputClasses} />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Notes</label>
                    <textarea name="notes" value={formState.notes} onChange={handleChange} rows={3} className={inputClasses} />
                </div>
            </form>
        </Modal>
    );
};