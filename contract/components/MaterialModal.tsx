
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, MaterialPurchase, MaterialMaster } from '../types';
import { formatCurrency, getYesterdayDateString } from '../utils/formatters';
import { ManageVendorsModal } from './ManageVendorsModal';
import { ManageMaterialsModal } from './ManageMaterialsModal';
import { useKeyboardEntry } from '../hooks/useKeyboardEntry';
import { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';

interface MaterialModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    purchaseToEdit?: MaterialPurchase | null;
}

export const MaterialModal: React.FC<MaterialModalProps> = ({ isOpen, onClose, appState, project, purchaseToEdit }) => {
    const isEditMode = !!purchaseToEdit;
    const { state, addMaterialPurchase, updateMaterialPurchase } = appState;

    const containerRef = useRef<HTMLDivElement>(null);
    const dateInputRef = useRef<HTMLInputElement>(null);

    const [date, setDate] = useState('');
    const [supplierId, setSupplierId] = useState('');
    const [materialId, setMaterialId] = useState('');
    const [quantity, setQuantity] = useState('');
    const [unit, setUnit] = useState('');
    const [pricePerUnit, setPricePerUnit] = useState('');
    const [vehicleRent, setVehicleRent] = useState('0');
    const [otherCharges, setOtherCharges] = useState('0');
    const [notes, setNotes] = useState('');

    const [isSaving, setIsSaving] = useState(false);
    
    const [isManageVendorsOpen, setIsManageVendorsOpen] = useState(false);
    const [isManageMaterialsOpen, setIsManageMaterialsOpen] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (purchaseToEdit) {
                setDate(purchaseToEdit.date);
                setSupplierId(purchaseToEdit.supplier_id);
                setMaterialId(purchaseToEdit.material_id);
                setQuantity(String(purchaseToEdit.quantity));
                setUnit(purchaseToEdit.unit);
                setPricePerUnit(String(purchaseToEdit.price_per_unit));
                setVehicleRent(String(purchaseToEdit.vehicle_rent));
                setOtherCharges(String(purchaseToEdit.other_charges));
                setNotes(purchaseToEdit.notes || '');
            } else {
                // Reset form
                setDate(getYesterdayDateString());
                setSupplierId('');
                setMaterialId('');
                setQuantity('');
                setUnit('');
                setPricePerUnit('');
                setVehicleRent('0');
                setOtherCharges('0');
                setNotes('');
            }
            setTimeout(() => dateInputRef.current?.focus(), 100);
        }
    }, [purchaseToEdit, isOpen]);
    
    // Auto-fill unit and price when material changes
    useEffect(() => {
        if (materialId && !isEditMode) {
            const material = state.material_master.find(m => m.id === materialId);
            if (material) {
                setUnit(material.default_unit);
                setPricePerUnit(String(material.default_price));
            }
        }
    }, [materialId, isEditMode, state.material_master]);

    // Calculations
    const totalPrice = useMemo(() => (parseFloat(quantity) || 0) * (parseFloat(pricePerUnit) || 0), [quantity, pricePerUnit]);
    const totalExpenses = useMemo(() => totalPrice + (parseFloat(vehicleRent) || 0) + (parseFloat(otherCharges) || 0), [totalPrice, vehicleRent, otherCharges]);
    
    const handleSubmit = (closeModal: boolean = true) => {
        // Validation check before submit
        if(!date || !materialId || !supplierId || !quantity) return;

        setIsSaving(true);

        const purchaseData = {
            project_id: project.id,
            date,
            supplier_id: supplierId,
            material_id: materialId,
            quantity: parseFloat(quantity) || 0,
            unit,
            price_per_unit: parseFloat(pricePerUnit) || 0,
            vehicle_rent: parseFloat(vehicleRent) || 0,
            other_charges: parseFloat(otherCharges) || 0,
            notes,
        };
        
        setTimeout(() => {
            if (isEditMode) {
                updateMaterialPurchase({ ...purchaseToEdit, ...purchaseData });
            } else {
                addMaterialPurchase(purchaseData);
            }
            setIsSaving(false);
            if(closeModal) {
                onClose();
            } else {
                // Reset fields for next entry (except date/supplier perhaps?)
                setMaterialId('');
                setQuantity('');
                setVehicleRent('0');
                setOtherCharges('0');
                setNotes('');
                // Keep date and supplier for rapid entry
            }
        }, 500);
    };

    useKeyboardEntry(containerRef, {
        onAdd: () => handleSubmit(false), // Ctrl+Enter -> Add & New
        onSubmit: () => handleSubmit(true), // Shift+Enter -> Save & Close
        onClose
    });

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-gov-orange/50 focus:bg-gov-orange/5 transition-all";

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={isEditMode ? 'Edit Material Purchase' : 'New Material Purchase'} fullScreen
                footer={
                     <>
                        <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                        <button type="button" onClick={() => handleSubmit(true)} disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity min-w-[120px]">
                            {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Purchase'}
                        </button>
                    </>
                }
            >
                <div className="relative pt-2 max-w-[1200px] mx-auto">
                    <KeyboardShortcutsHelp className="absolute top-0 right-0 z-10" />
                    <form id="material-form" ref={containerRef} className="space-y-3" onSubmit={(e) => { e.preventDefault(); handleSubmit(true); }}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Date</label>
                                <input ref={dateInputRef} type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} required />
                            </div>
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-[10px] font-bold text-gov-grey dark:text-gray-400 uppercase tracking-wider">Supplier</label>
                                    <button type="button" onClick={() => setIsManageVendorsOpen(true)} className="text-[10px] text-gov-orange font-bold hover:underline uppercase">Manage</button>
                                </div>
                                <select value={supplierId} onChange={e => setSupplierId(e.target.value)} className={inputClasses} required>
                                    <option value="">-- Select Supplier --</option>
                                    {state.vendors.map(v => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 uppercase tracking-wider">Material</label>
                                <button type="button" onClick={() => setIsManageMaterialsOpen(true)} className="text-[10px] text-gov-orange font-bold hover:underline uppercase">Manage</button>
                            </div>
                            <select value={materialId} onChange={e => setMaterialId(e.target.value)} className={inputClasses} required>
                                <option value="">-- Select Material --</option>
                                {state.material_master.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Quantity</label>
                                <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} className={inputClasses} required />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Unit</label>
                                <input type="text" value={unit} onChange={e => setUnit(e.target.value)} className={inputClasses} required />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Price per Unit (₹)</label>
                                <input type="number" value={pricePerUnit} onChange={e => setPricePerUnit(e.target.value)} className={inputClasses} required />
                            </div>
                        </div>
                        <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Total Price (₹)</label>
                            <input type="text" value={formatCurrency(totalPrice)} readOnly className={`${inputClasses} bg-gray-100 dark:bg-gray-800 cursor-not-allowed font-bold`} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Vehicle Rent (₹)</label>
                                <input type="number" value={vehicleRent} onChange={e => setVehicleRent(e.target.value)} className={inputClasses} />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Other Charges (₹)</label>
                                <input type="number" value={otherCharges} onChange={e => setOtherCharges(e.target.value)} className={inputClasses} />
                            </div>
                        </div>
                        <div className="p-3 bg-gray-100 dark:bg-gray-900 rounded-xl mt-2">
                            <div className="flex justify-between items-center text-lg font-bold">
                                <span>Total Expenses:</span>
                                <span className="font-mono text-gov-orange">{formatCurrency(totalExpenses)}</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Notes</label>
                            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} />
                        </div>
                    </form>
                </div>
            </Modal>
            {isManageVendorsOpen && (
                <ManageVendorsModal
                    isOpen={isManageVendorsOpen}
                    onClose={() => setIsManageVendorsOpen(false)}
                    appState={appState}
                />
            )}
            {isManageMaterialsOpen && (
                <ManageMaterialsModal
                    isOpen={isManageMaterialsOpen}
                    onClose={() => setIsManageMaterialsOpen(false)}
                    appState={appState}
                />
            )}
        </>
    );
};
