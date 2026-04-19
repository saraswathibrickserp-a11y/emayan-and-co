
import React, { useState, useEffect } from 'react';
import { AppStateHook, Vendor } from '../types';
import { toast } from '../utils/toast';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { useGlobalVendors } from '../hooks/useGlobalVendors';

interface VendorModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState?: AppStateHook; // Keep for backward compatibility but not used
    vendorToEdit?: Vendor | null;
}

const InfoIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
);

export const VendorModal: React.FC<VendorModalProps> = ({ isOpen, onClose, appState, vendorToEdit }) => {
    // RULE 1: Use global vendors hook instead of business AppState
    const { addVendor, updateVendor } = useGlobalVendors();
    const isEditMode = !!vendorToEdit;
    const [isSaving, setIsSaving] = useState(false);

    const [formState, setFormState] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
    });

    useEffect(() => {
        if (vendorToEdit) {
            setFormState({
                name: vendorToEdit.name,
                phone: vendorToEdit.phone || '',
                email: vendorToEdit.email || '',
                address: vendorToEdit.address || '',
            });
        } else {
            setFormState({ name: '', phone: '', email: '', address: '' });
        }
    }, [vendorToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formState.name.trim()) {
            toast('Vendor name is required', 'error');
            return;
        }

        setIsSaving(true);
        try {
            const vendorData = {
                name: formState.name.trim(),
                phone: formState.phone.trim() || undefined,
                email: formState.email.trim() || undefined,
                address: formState.address.trim() || undefined,
            };

            if (isEditMode) {
                await updateVendor(vendorToEdit!.id, vendorData);
                toast('Vendor updated successfully!', 'success');
            } else {
                await addVendor(vendorData);
                toast('Vendor added successfully!', 'success');
            }
            setIsSaving(false);
            onClose();
        } catch (error: any) {
            toast(error?.message || 'Failed to save vendor', 'error');
            setIsSaving(false);
        }
    };

    const inputClasses = "block w-full px-4 py-3 bg-white/50 dark:bg-black/20 backdrop-blur-sm border border-border dark:border-dark-border/50 rounded-xl text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-dark-primary transition-all";
    const primaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold py-3 px-8 rounded-xl hover:bg-primary-hover hover:shadow-glow-primary dark:hover:shadow-glow-primary-dark transition-all duration-300 shadow-lg transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none";
    const secondaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-white/50 dark:bg-white/10 backdrop-blur-sm border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-semibold px-8 py-3 rounded-xl hover:bg-white/80 dark:hover:bg-white/20 transition-colors";
    
    const icon = <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V10a2 2 0 00-2-2h-4a2 2 0 00-2 2v11m-4-11v11m-4-11v11m-4-11v11M3 21h18" /></svg>;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Vendor' : 'Add New Vendor'}
            icon={icon}
            footer={
                <>
                    <button type="button" onClick={onClose} className={secondaryButtonClasses}>Cancel</button>
                    <button type="submit" form="vendor-form" className={primaryButtonClasses} disabled={isSaving}>
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Save Vendor'}
                    </button>
                </>
            }
        >
            <form id="vendor-form" onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Vendor Name *</label>
                    <input type="text" name="name" value={formState.name} onChange={handleChange} className={inputClasses} placeholder="e.g., Ash Suppliers Inc." required />
                </div>
                <div>
                    <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Phone</label>
                    <input type="tel" name="phone" value={formState.phone} onChange={handleChange} className={inputClasses} placeholder="e.g., 9876543210"/>
                </div>
                <div>
                    <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Email</label>
                    <input type="email" name="email" value={formState.email} onChange={handleChange} className={inputClasses} placeholder="e.g., contact@ashinc.com" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Address</label>
                    <textarea name="address" value={formState.address} onChange={handleChange} rows={3} className={inputClasses} placeholder="e.g., 123 Industrial Area, Delhi" />
                </div>

                <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Payment Terms</label>
                    <input type="text" name="paymentTerms" value={formState.paymentTerms} onChange={handleChange} className={inputClasses} placeholder="e.g., Net 30, COD" />
                </div>
            </form>
        </Modal>
    );
};
