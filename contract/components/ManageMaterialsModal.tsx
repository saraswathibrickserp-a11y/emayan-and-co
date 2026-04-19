import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, MaterialMaster } from '../types';
import { ConfirmationModal } from '../../components/ConfirmationModal';

// Icons
const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ManageMaterialsModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

export const ManageMaterialsModal: React.FC<ManageMaterialsModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addMaterialMaster, updateMaterialMaster, deleteMaterialMasters } = appState;
    const [formState, setFormState] = useState({ name: '', default_unit: 'Bag', default_price: '0', reorder_threshold: '0' });
    const [editingMaterial, setEditingMaterial] = useState<MaterialMaster | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.name) return;
        setIsSaving(true);
        setTimeout(() => {
            const materialData = {
                name: formState.name,
                default_unit: formState.default_unit,
                default_price: parseFloat(formState.default_price) || 0,
                reorder_threshold: parseFloat(formState.reorder_threshold) || 0,
            };
            if (editingMaterial) {
                updateMaterialMaster({ ...editingMaterial, ...materialData });
            } else {
                addMaterialMaster(materialData);
            }
            setIsSaving(false);
            setFormState({ name: '', default_unit: 'Bag', default_price: '0', reorder_threshold: '0' });
            setEditingMaterial(null);
        }, 300);
    };
    
    const handleEdit = (material: MaterialMaster) => {
        setEditingMaterial(material);
        setFormState({ name: material.name, default_unit: material.default_unit, default_price: String(material.default_price), reorder_threshold: String(material.reorder_threshold) });
    };

    const cancelEdit = () => {
        setEditingMaterial(null);
        setFormState({ name: '', default_unit: 'Bag', default_price: '0', reorder_threshold: '0' });
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Manage Materials" size="4xl"
                footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Done</button>}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[60vh]">
                    {/* Form Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold">{editingMaterial ? 'Edit Material' : 'Add New Material'}</h3>
                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div><label>Material Name*</label><input value={formState.name} onChange={e => setFormState(p => ({...p, name: e.target.value}))} className={inputClasses} required/></div>
                            <div className="grid grid-cols-2 gap-3">
                                <div><label>Default Unit</label><input value={formState.default_unit} onChange={e => setFormState(p => ({...p, default_unit: e.target.value}))} className={inputClasses}/></div>
                                <div><label>Default Price (₹)</label><input type="number" value={formState.default_price} onChange={e => setFormState(p => ({...p, default_price: e.target.value}))} className={inputClasses}/></div>
                            </div>
                            <div><label>Reorder Threshold</label><input type="number" value={formState.reorder_threshold} onChange={e => setFormState(p => ({...p, reorder_threshold: e.target.value}))} className={inputClasses}/></div>
                            <div className="flex gap-2 pt-2">
                                <button type="submit" disabled={isSaving} className="w-full bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[100px]">{isSaving ? <Spinner/> : editingMaterial ? 'Save Changes' : 'Add'}</button>
                                {editingMaterial && <button type="button" onClick={cancelEdit} className="w-full bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>}
                            </div>
                        </form>
                    </div>
                    {/* List Section */}
                    <div className="overflow-y-auto border rounded-lg p-2">
                        {state.material_master.map(material => (
                            <div key={material.id} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50">
                                <div>
                                    <p className="font-medium">{material.name}</p>
                                    <p className="text-xs text-gov-grey">{material.default_unit}</p>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => handleEdit(material)} className="p-1.5 rounded-full hover:bg-gov-orange/10"><EditIcon/></button>
                                    <button onClick={() => setConfirmDeleteId(material.id)} className="p-1.5 text-red-500 rounded-full hover:bg-red-500/10"><TrashIcon/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Modal>
            {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={() => {deleteMaterialMasters([confirmDeleteId]); setConfirmDeleteId(null);}} title="Confirm Delete" variant="destructive" confirmText="Delete"><p>Delete this material? This action might be blocked if it's in use.</p></ConfirmationModal>}
        </>
    );
};