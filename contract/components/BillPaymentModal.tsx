
import React, { useState, useMemo, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Bill } from '../types';
import { formatCurrency, getYesterdayDateString } from '../utils/formatters';

interface BillPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    bill: Bill;
}

export const BillPaymentModal: React.FC<BillPaymentModalProps> = ({ isOpen, onClose, appState, bill }) => {
    const { addPaymentToBill } = appState;
    const [date, setDate] = useState('');
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const totalPaid = useMemo(() => (bill.payments || []).reduce((sum, p) => sum + p.amount, 0), [bill.payments]);
    const pendingAmount = bill.net_payable_amount - totalPaid;

    useEffect(() => {
        if (isOpen) {
            setAmount(String(pendingAmount > 0 ? pendingAmount : ''));
            setDate(getYesterdayDateString());
            setNotes('');
        }
    }, [isOpen, pendingAmount]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const paymentAmount = parseFloat(amount) || 0;
        if (paymentAmount <= 0) {
            alert("Payment amount must be greater than zero.");
            return;
        }
        if (paymentAmount > pendingAmount) {
            alert("Payment amount cannot exceed the pending amount.");
            return;
        }

        setIsSaving(true);
        addPaymentToBill(bill.id, { date, amount: paymentAmount, notes });
        setTimeout(() => {
            setIsSaving(false);
            onClose();
        }, 300);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Add Payment for ${bill.bill_number}`}
            size="lg"
            footer={<>
                <button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                <button type="submit" form="payment-form" disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                    {isSaving ? <Spinner /> : 'Record Payment'}
                </button>
            </>}
        >
            <form id="payment-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg space-y-1">
                    <div className="flex justify-between text-sm"><span>Net Payable:</span><span className="font-mono">{formatCurrency(bill.net_payable_amount)}</span></div>
                    <div className="flex justify-between text-sm"><span>Total Paid:</span><span className="font-mono">{formatCurrency(totalPaid)}</span></div>
                    <hr className="dark:border-gray-600 my-1"/>
                    <div className="flex justify-between font-bold"><span>Pending Amount:</span><span className="font-mono text-gov-danger">{formatCurrency(pendingAmount)}</span></div>
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">Payment Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} required />
                    </div>
                    <div>
                        <label className="text-sm">Amount Received (₹)</label>
                        <input type="number" value={amount} onChange={e => setAmount(e.target.value)} className={inputClasses} required />
                    </div>
                </div>
                 <div>
                    <label className="text-sm">Notes</label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} />
                </div>
            </form>
        </Modal>
    );
};
