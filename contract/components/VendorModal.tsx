import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Vendor } from '../types';
import { VENDOR_SERVICE_TYPES } from '../constants';
import { toast } from '../utils/toast';

interface VendorModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    vendorToEdit?: Vendor | null;
}

export const VendorModal: React.FC<VendorModalProps> = ({ isOpen, onClose, appState, vendorToEdit }) => {
    const isEditMode = !!vendorToEdit;
    const { addVendor, updateVendor } = appState;

    const [formState, setFormState] = useState({
        vendor_name: '',
        contact_person: '',
        phone_number: '',
        email: '',
        address: '',
        gst_number: '',
        pan_number: '',
        service_type: VENDOR_SERVICE_TYPES[0],
        notes: '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (vendorToEdit) {
                setFormState({
                    vendor_name: vendorToEdit.vendor_name,
                    contact_person: vendorToEdit.contact_person || '',
                    phone_number: vendorToEdit.phone_number || '',
                    email: vendorToEdit.email || '',
                    address: vendorToEdit.address || '',
                    gst_number: vendorToEdit.gst_number || '',
                    pan_number: vendorToEdit.pan_number || '',
                    service_type: vendorToEdit.service_type || VENDOR_SERVICE_TYPES[0],
                    notes: vendorToEdit.notes || '',
                });
            } else {
                 setFormState({
                    vendor_name: '', contact_person: '', phone_number: '', email: '',
                    address: '', gst_number: '', pan_number: '',
                    service_type: VENDOR_SERVICE_TYPES[0], notes: '',
                });
            }
            setErrors({});
        }
    }, [vendorToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({...prev, [name]: ''}));
    };
    
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formState.vendor_name.trim()) newErrors.vendor_name = "Vendor Name is required.";
        if (!formState.phone_number.trim()) newErrors.phone_number = "Phone Number is required.";
        if (formState.phone_number.trim() && !/^\d{10}$/.test(formState.phone_number.trim())) {
            newErrors.phone_number = "Please enter a valid 10-digit phone number.";
        }
        if (formState.gst_number.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formState.gst_number.trim().toUpperCase())) {
            newErrors.gst_number = "Please enter a valid GSTIN format.";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        
        setIsSaving(true);

        const vendorData = {
            ...formState,
            vendor_name: formState.vendor_name.trim(),
        };

        setTimeout(() => {
            if (isEditMode) {
                updateVendor({ ...vendorToEdit!, ...vendorData });
            } else {
                addVendor(vendorData);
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
            title={isEditMode ? 'Edit Vendor' : 'New Vendor'}
            size="3xl"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg">Cancel</button>
                    <button type="submit" form="vendor-form" disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Vendor'}
                    </button>
                </>
            }
        >
            <form id="vendor-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-1">Vendor Name*</label>
                        <input type="text" name="vendor_name" value={formState.vendor_name} onChange={handleChange} className={`${inputClasses} ${errors.vendor_name && errorInputClasses}`} />
                        {errors.vendor_name && <p className="text-red-500 text-xs mt-1">{errors.vendor_name}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Contact Person</label>
                        <input type="text" name="contact_person" value={formState.contact_person} onChange={handleChange} className={inputClasses} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Phone*</label>
                        <input type="text" name="phone_number" value={formState.phone_number} onChange={handleChange} className={`${inputClasses} ${errors.phone_number && errorInputClasses}`} />
                        {errors.phone_number && <p className="text-red-500 text-xs mt-1">{errors.phone_number}</p>}
                    </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">Email</label>
                        <input type="email" name="email" value={formState.email} onChange={handleChange} className={inputClasses} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Service Type</label>
                        <select name="service_type" value={formState.service_type} onChange={handleChange} className={inputClasses}>
                            {VENDOR_SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">GST Number</label>
                        <input type="text" name="gst_number" value={formState.gst_number} onChange={handleChange} className={`${inputClasses} ${errors.gst_number && errorInputClasses}`} />
                        {errors.gst_number && <p className="text-red-500 text-xs mt-1">{errors.gst_number}</p>}
                    </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">PAN Number</label>
                        <input type="text" name="pan_number" value={formState.pan_number} onChange={handleChange} className={inputClasses} />
                    </div>
                     <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-1">Address</label>
                        <textarea name="address" value={formState.address} onChange={handleChange} rows={2} className={inputClasses} />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-1">Notes</label>
                        <textarea name="notes" value={formState.notes} onChange={handleChange} rows={2} className={inputClasses} />
                    </div>
                </div>
            </form>
        </Modal>
    );
};