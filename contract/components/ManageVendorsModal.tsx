import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Vendor } from '../types';
import { VENDOR_SERVICE_TYPES } from '../constants';
import { ConfirmationModal } from '../../components/ConfirmationModal';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ManageVendorsModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

export const ManageVendorsModal: React.FC<ManageVendorsModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addVendor, updateVendor, deleteVendors } = appState;
    const [formState, setFormState] = useState({ vendor_name: '', service_type: VENDOR_SERVICE_TYPES[0] });
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.vendor_name) return;
        setIsSaving(true);
        setTimeout(() => {
            if (editingVendor) {
                updateVendor({ ...editingVendor, ...formState });
            } else {
                addVendor(formState as any);
            }
            setIsSaving(false);
            setFormState({ vendor_name: '', service_type: VENDOR_SERVICE_TYPES[0] });
            setEditingVendor(null);
        }, 300);
    };
    
    const handleEdit = (vendor: Vendor) => {
        setEditingVendor(vendor);
        setFormState({ vendor_name: vendor.vendor_name, service_type: vendor.service_type || VENDOR_SERVICE_TYPES[0] });
    };

    const cancelEdit = () => {
        setEditingVendor(null);
        setFormState({ vendor_name: '', service_type: VENDOR_SERVICE_TYPES[0] });
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Manage Vendors" size="3xl"
                footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[50vh]">
                    {/* Form Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold">{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</h3>
                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div><label>Vendor Name*</label><input value={formState.vendor_name} onChange={e => setFormState(p => ({...p, vendor_name: e.target.value}))} className={inputClasses} required/></div>
                            <div><label>Service Type</label><select value={formState.service_type} onChange={e => setFormState(p => ({...p, service_type: e.target.value}))} className={inputClasses}>{VENDOR_SERVICE_TYPES.map(s => <option key={s}>{s}</option>)}</select></div>
                            <div className="flex gap-2">
                                <button type="submit" disabled={isSaving} className="w-full bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[100px]">{isSaving ? <Spinner/> : editingVendor ? 'Save Changes' : 'Add'}</button>
                                {editingVendor && <button type="button" onClick={cancelEdit} className="w-full bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>}
                            </div>
                        </form>
                    </div>
                    {/* List Section */}
                    <div className="overflow-y-auto border rounded-lg p-2">
                        {state.vendors.map(vendor => (
                            <div key={vendor.id} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50">
                                <div>
                                    <p className="font-medium">{vendor.vendor_name}</p>
                                    <p className="text-xs text-gov-grey">{vendor.service_type}</p>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => handleEdit(vendor)} className="p-1.5 rounded-full hover:bg-gov-orange/10"><EditIcon/></button>
                                    <button onClick={() => setConfirmDeleteId(vendor.id)} className="p-1.5 text-red-500 rounded-full hover:bg-red-500/10"><TrashIcon/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Modal>
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={() => {deleteVendors([confirmDeleteId]); setConfirmDeleteId(null);}} title="Confirm Delete" variant="destructive" confirmText="Delete"><p>Delete this vendor? This action might be blocked if it's in use.</p></ConfirmationModal>}
        </>
    );
};