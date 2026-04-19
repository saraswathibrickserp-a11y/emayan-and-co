import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, VendorPayment, PaymentMode, Vendor } from '../types';
import { toast } from '../utils/toast';
import { formatCurrency, getTodayDateString } from '../utils/formatters';
import { PAYMENT_MODES } from '../types';

interface AddVendorPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    vendor: Vendor;
    pendingAmount: number;
}

export const AddVendorPaymentModal: React.FC<AddVendorPaymentModalProps> = ({ isOpen, onClose, appState, vendor, pendingAmount }) => {
    const { addVendorPayment } = appState;
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState('');
    const [mode, setMode] = useState<PaymentMode>('Bank Transfer');
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    useEffect(() => {
        if (isOpen) {
            setAmount(String(pendingAmount > 0 ? pendingAmount.toFixed(2) : ''));
            setDate(getTodayDateString());
            setNotes('');
            setMode('Bank Transfer');
        }
    }, [isOpen, pendingAmount]);
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const paymentAmount = parseFloat(amount) || 0;
        if (paymentAmount <= 0) {
            toast("Payment amount must be greater than zero.", "error");
            return;
        }

        setIsSaving(true);
        setTimeout(() => {
            addVendorPayment({
                vendorId: vendor.id,
                date: date || getTodayDateString(),
                amount: paymentAmount,
                mode,
                notes
            });
            toast("Payment added successfully!", "success");
            setIsSaving(false);
            onClose();
        }, 300);
    };
    
    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:text-dark-text-primary";
    
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Add Payment for ${vendor.name}`}
            size="lg"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-white dark:bg-dark-border border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-medium px-4 py-2 rounded-lg">Cancel</button>
                    <button type="submit" form="vendor-payment-form" disabled={isSaving} className="bg-primary text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                        {isSaving ? <Spinner /> : 'Add Payment'}
                    </button>
                </>
            }
        >
            <form id="vendor-payment-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="p-3 bg-gray-100 dark:bg-dark-content-area rounded-lg">
                    <div className={`flex justify-between font-bold ${pendingAmount > 0.01 ? 'text-negative dark:text-dark-negative' : 'text-positive dark:text-dark-positive'}`}>
                        <span>Pending Amount:</span>
                        <span>{formatCurrency(pendingAmount)}</span>
                    </div>
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">Payment Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} required />
                    </div>
                    <div>
                        <label className="text-sm">Amount Paid (₹)</label>
                        <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className={inputClasses} required />
                    </div>
                </div>
                <div>
                    <label className="text-sm">Payment Mode</label>
                    <select value={mode} onChange={e => setMode(e.target.value as PaymentMode)} className={inputClasses}>
                        {PAYMENT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                </div>
                 <div>
                    <label className="text-sm">Notes</label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} />
                </div>
            </form>
        </Modal>
    );
};