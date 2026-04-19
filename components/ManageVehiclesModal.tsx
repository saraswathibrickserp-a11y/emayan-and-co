
import React, { useState } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, Vehicle } from '../types';
import { ConfirmationModal } from './ConfirmationModal';
import { toast } from '../utils/toast';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const CheckIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const XIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;

interface ManageVehiclesModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
}

export const ManageVehiclesModal: React.FC<ManageVehiclesModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addVehicle, updateVehicle, deleteVehicles } = appState;
    const [isSaving, setIsSaving] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    
    const [formState, setFormState] = useState({
        vehicleNumber: '',
        vehicleType: '',
        ownerName: ''
    });

    const handleEdit = (v: Vehicle) => {
        setEditingVehicle(v);
        setFormState({
            vehicleNumber: v.vehicleNumber,
            vehicleType: v.vehicleType || '',
            ownerName: v.ownerName || ''
        });
    };

    const handleReset = () => {
        setEditingVehicle(null);
        setFormState({ vehicleNumber: '', vehicleType: '', ownerName: '' });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.vehicleNumber.trim()) {
            toast("Vehicle number is required", "warning");
            return;
        }

        setIsSaving(true);
        try {
            if (editingVehicle) {
                await updateVehicle({ ...editingVehicle, ...formState });
            } else {
                await addVehicle(formState);
            }
            handleReset();
        } finally {
            setIsSaving(false);
        }
    };

    const executeDelete = async () => {
        if (confirmDeleteId) {
            await deleteVehicles([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50";

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title="Manage Vehicles"
                size="3xl"
                footer={<button onClick={onClose} className="bg-primary text-white font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <h3 className="text-sm font-bold text-text-secondary uppercase tracking-widest mb-4">
                            {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1">Vehicle Number</label>
                                <input
                                    type="text"
                                    value={formState.vehicleNumber}
                                    onChange={e => setFormState({ ...formState, vehicleNumber: e.target.value.toUpperCase() })}
                                    className={inputClasses}
                                    placeholder="e.g. TN 58 AB 1234"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1">Type</label>
                                <input
                                    type="text"
                                    value={formState.vehicleType}
                                    onChange={e => setFormState({ ...formState, vehicleType: e.target.value })}
                                    className={inputClasses}
                                    placeholder="e.g. Lorry, Tractor, Tipper"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1">Owner Name</label>
                                <input
                                    type="text"
                                    value={formState.ownerName}
                                    onChange={e => setFormState({ ...formState, ownerName: e.target.value })}
                                    className={inputClasses}
                                    placeholder="e.g. Self or Outsourced Name"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button type="submit" disabled={isSaving} className="flex-1 bg-primary text-white font-bold py-2 rounded-lg hover:bg-primary-hover transition-all">
                                    {isSaving ? <Spinner /> : editingVehicle ? 'Update' : 'Add Vehicle'}
                                </button>
                                {editingVehicle && (
                                    <button type="button" onClick={handleReset} className="px-4 py-2 border border-border dark:border-dark-border rounded-lg">
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="flex flex-col">
                        <h3 className="text-sm font-bold text-text-secondary uppercase tracking-widest mb-4">Vehicle List</h3>
                        <div className="flex-1 overflow-y-auto max-h-[300px] border border-border dark:border-dark-border rounded-xl">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-row-alt dark:bg-dark-row-alt sticky top-0 z-10 text-[10px] uppercase font-black text-text-secondary">
                                    <tr>
                                        <th className="p-3">Vehicle #</th>
                                        <th className="p-3">Type</th>
                                        <th className="p-3 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border dark:divide-dark-border">
                                    {state.vehicles.map(v => (
                                        <tr key={v.id} className="hover:bg-gray-50 dark:hover:bg-dark-row-alt transition-colors">
                                            <td className="p-3 font-bold">{v.vehicleNumber}</td>
                                            <td className="p-3 text-xs text-text-secondary">{v.vehicleType || '—'}</td>
                                            <td className="p-3">
                                                <div className="flex justify-center gap-1">
                                                    <button onClick={() => handleEdit(v)} className="p-1.5 text-text-secondary hover:text-primary transition-colors"><EditIcon /></button>
                                                    <button onClick={() => setConfirmDeleteId(v.id)} className="p-1.5 text-text-secondary hover:text-negative transition-colors"><TrashIcon /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {state.vehicles.length === 0 && (
                                        <tr>
                                            <td colSpan={3} className="p-8 text-center text-text-secondary italic">No vehicles added.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </Modal>

            {confirmDeleteId && (
                <ConfirmationModal
                    isOpen={!!confirmDeleteId}
                    onClose={() => setConfirmDeleteId(null)}
                    onConfirm={executeDelete}
                    title="Confirm Delete"
                    variant="destructive"
                    confirmText="Delete"
                >
                    <p>Delete vehicle record? This won't affect past sales, but it will be removed from future selection.</p>
                </ConfirmationModal>
            )}
        </>
    );
};
