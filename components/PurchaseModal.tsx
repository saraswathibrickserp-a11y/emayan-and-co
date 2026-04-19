
import React, { useState, useEffect, useMemo } from 'react';
import { AppStateHook, Material, Purchase, MaterialLedgers } from '../types';
import { toast } from '../utils/toast';
import { getTodayDateString, formatCurrency, formatNumber, formatDate, toYYYYMMDD } from '../utils/formatters';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { InfoCard } from './InfoCard';
import { useTheme } from '../hooks/useTheme';
import { useGlobalVendors } from '../hooks/useGlobalVendors';
import { UNIT_CONVERSIONS, getDefaultUnit } from '../utils/units';

interface PurchaseModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    purchaseToEdit?: Purchase | null;
    materialLedgers: MaterialLedgers;
}

const Stat: React.FC<{ label: string, value: string | React.ReactNode, className?: string }> = ({ label, value, className }) => (
    <div className={`text-sm ${className} flex justify-between`}>
        <span className="text-text-secondary dark:text-dark-text-secondary">{label}: </span>
        <span className="font-semibold font-mono text-text-primary dark:text-dark-text-primary">{value}</span>
    </div>
);

export const PurchaseModal: React.FC<PurchaseModalProps> = ({ isOpen, onClose, appState, purchaseToEdit, materialLedgers }) => {
    const { state, addPurchase, updatePurchase } = appState;
    const { purchases, materials } = state;
    
    // RULE 1: Use global vendors hook instead of business state
    const { vendors } = useGlobalVendors();
    
    const isEditMode = !!purchaseToEdit;
    const [theme] = useTheme();

    const [date, setDate] = useState('');
    const [material, setMaterial] = useState<Material>(materials[0] || '');
    const [quantity, setQuantity] = useState('');
    const [unit, setUnit] = useState<'Unit' | 'Tonne' | 'Bags'>('Unit');
    const [amount, setAmount] = useState('');
    const [vendorId, setVendorId] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const impliedPrice = (parseFloat(amount) > 0 && parseFloat(quantity) > 0) 
        ? parseFloat(amount) / (parseFloat(quantity) * UNIT_CONVERSIONS[unit]) 
        : 0;

    useEffect(() => {
        if (purchaseToEdit) {
            setDate(purchaseToEdit.date);
            setMaterial(purchaseToEdit.material);
            
            // Determine unit and adjust quantity for display
            const savedUnit = purchaseToEdit.unit as 'Unit' | 'Tonne' | 'Bags';
            const defaultUnit = getDefaultUnit(purchaseToEdit.material);
            const activeUnit = savedUnit || defaultUnit;
            
            setUnit(activeUnit);
            const displayQty = purchaseToEdit.quantity / UNIT_CONVERSIONS[activeUnit];
            setQuantity(String(displayQty));
            
            setAmount(String(purchaseToEdit.amount));
            setVendorId(purchaseToEdit.vendorId || '');
        } else {
            setDate(getTodayDateString());
            const firstMaterial = materials[0] || '';
            setMaterial(firstMaterial);
            setUnit(getDefaultUnit(firstMaterial));
            setQuantity('');
            setAmount('');
            setVendorId('');
        }
    }, [purchaseToEdit, isOpen, materials]);

    const priceComparison = useMemo(() => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const thirtyDaysAgoStr = toYYYYMMDD(thirtyDaysAgo);

        const recentPurchases = purchases.filter(p => p.material === material && p.date >= thirtyDaysAgoStr);
        if (recentPurchases.length === 0) return null;

        const totalAmount = recentPurchases.reduce((sum, p) => sum + p.amount, 0);
        const totalQuantity = recentPurchases.reduce((sum, p) => sum + p.quantity, 0);
        const avgPrice = totalQuantity > 0 ? totalAmount / totalQuantity : 0;
        
        const currentPrice = impliedPrice;
        if (avgPrice === 0 || currentPrice === 0) return null;

        const difference = ((currentPrice - avgPrice) / avgPrice) * 100;
        return { avgPrice, difference };
    }, [purchases, material, impliedPrice]);

    const handleMaterialChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newMaterial = e.target.value as Material;
        setMaterial(newMaterial);
        setUnit(getDefaultUnit(newMaterial));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log('[PurchaseModal] Form submitted');
        console.log('[PurchaseModal] Material:', material);
        
        if (!material) { 
            console.warn('[PurchaseModal] No material selected');
            toast('Please select a material.', 'error'); 
            return; 
        }
        
        setIsSaving(true);
        
        // Convert quantity back to KG for storage
        const qtyInKg = (parseFloat(quantity) || 0) * UNIT_CONVERSIONS[unit];
        
        const purchaseData = {
            date: date || getTodayDateString(),
            material,
            quantity: qtyInKg,
            unit, // Save the unit as metadata
            amount: parseFloat(amount) || 0,
            vendorId: vendorId || undefined
        };
        
        console.log('[PurchaseModal] Purchase data to save:', purchaseData);
        console.log('[PurchaseModal] Is edit mode:', isEditMode);
        
        try {
            let success;
            if (isEditMode) {
                console.log('[PurchaseModal] Calling updatePurchase');
                success = await updatePurchase({ 
                    ...purchaseToEdit!, 
                    ...purchaseData, 
                    paymentStatus: purchaseToEdit?.paymentStatus || 'Unpaid', 
                    payments: purchaseToEdit?.payments || [] 
                });
                console.log('[PurchaseModal] updatePurchase returned:', success);
            } else {
                console.log('[PurchaseModal] Calling addPurchase');
                success = await addPurchase(purchaseData);
                console.log('[PurchaseModal] addPurchase returned:', success);
            }
            
            setIsSaving(false);
            
            if (success) {
                console.log('[PurchaseModal] Success! Closing modal');
                onClose();
            } else {
                console.warn('[PurchaseModal] Operation returned false, keeping modal open');
                toast('Failed to save purchase', 'error');
            }
        } catch (error) {
            console.error('[PurchaseModal] Error during submit:', error);
            toast('Error saving purchase', 'error');
            setIsSaving(false);
        }
    };

    const inputClasses = "block w-full px-4 py-3 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-dark-primary transition-all appearance-none";
    const primaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold py-3 px-8 rounded-xl hover:bg-primary-hover shadow-lg disabled:opacity-50 transition-all";
    const secondaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-white dark:bg-dark-content-area border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-semibold px-8 py-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";
    
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Purchase' : 'Add New Purchase'}
            footer={
                <>
                    <button type="button" onClick={onClose} className={secondaryButtonClasses}>Cancel</button>
                    <button type="submit" form="purchase-form" className={primaryButtonClasses} disabled={isSaving}>
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Save Purchase'}
                    </button>
                </>
            }
        >
            <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                <form id="purchase-form" onSubmit={handleSubmit} className="md:col-span-3 space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Material</label>
                            <div className="relative">
                                <select value={material} onChange={handleMaterialChange} className={inputClasses}>
                                    {materials.map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Unit</label>
                            <div className="relative">
                                <select 
                                    value={unit} 
                                    onChange={(e) => setUnit(e.target.value as any)} 
                                    className={inputClasses}
                                >
                                    <option value="Unit">Unit</option>
                                    <option value="Tonne">Tonne</option>
                                    <option value="Bags">Bags</option>
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Supplier</label>
                        <div className="relative">
                            <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className={inputClasses}>
                                <option value="">-- Select Vendor --</option>
                                {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Quantity ({unit})</label>
                            <input 
                                type="number" 
                                value={quantity} 
                                onChange={(e) => setQuantity(e.target.value)} 
                                placeholder={`e.g., ${unit === 'Bags' ? '200' : unit === 'Tonne' ? '5' : '100'}`} 
                                className={inputClasses} 
                            />
                            {unit !== 'Unit' && quantity && (
                                <p className="mt-1 text-xs text-text-secondary dark:text-dark-text-secondary">
                                    = {(parseFloat(quantity) || 0) * UNIT_CONVERSIONS[unit]} kg
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">Total Amount (Rs.)</label>
                            <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g., 25000.00" className={inputClasses} />
                        </div>
                    </div>
                    {impliedPrice > 0 && (
                        <div className="text-sm text-text-secondary dark:text-dark-text-secondary bg-gray-100 dark:bg-gray-800/50 p-4 rounded-xl border border-border dark:border-dark-border text-center">
                            Implied Rate: <span className="font-bold text-primary dark:text-dark-primary font-mono">{formatCurrency(impliedPrice)} / kg</span>
                        </div>
                    )}
                </form>

                <aside className="md:col-span-2 space-y-4">
                    <InfoCard title="Current Stock Info">
                        <div className="space-y-2">
                            <Stat label="Quantity" value={`${formatNumber(materialLedgers[material]?.totalQuantity || 0, 1)} kg`} />
                            <Stat label="Avg. Rate" value={formatCurrency(materialLedgers[material]?.avgCost || 0)} />
                            <Stat label="Total Value" value={formatCurrency(materialLedgers[material]?.totalValue || 0)} />
                        </div>
                    </InfoCard>

                    {priceComparison && (
                        <InfoCard title="Price vs 30-Day Avg." delay={0.1}>
                            <p className={`text-xl font-bold font-mono ${priceComparison.difference >= 0 ? 'text-negative' : 'text-positive'}`}>
                                {priceComparison.difference >= 0 ? '+' : ''}{priceComparison.difference.toFixed(1)}%
                            </p>
                            <p className="text-[10px] opacity-70">Avg. price was {formatCurrency(priceComparison.avgPrice)}/kg</p>
                        </InfoCard>
                    )}
                </aside>
            </div>
        </Modal>
    );
};
