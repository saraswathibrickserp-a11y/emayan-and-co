
import React, { useState, useMemo } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, Purchase, PaymentMode, PurchasePayment } from '../types';
import { toast } from '../utils/toast';
import { formatCurrency, formatDate, getTodayDateString } from '../utils/formatters';
import { PAYMENT_MODES } from '../types';
import { useTheme } from '../hooks/useTheme';

interface PurchasePaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    purchase: Purchase;
}

const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

export const PurchasePaymentModal: React.FC<PurchasePaymentModalProps> = ({ isOpen, onClose, appState, purchase }) => {
    const { addPaymentToPurchase, deletePaymentFromPurchase, state } = appState;
    const [activeTab, setActiveTab] = useState<'details' | 'add'>('details');
    
    // Get the live version of the purchase from state to ensure updates reflect immediately
    const livePurchase = useMemo(() => {
        return state.purchases.find(p => p.id === purchase.id) || purchase;
    }, [state.purchases, purchase.id, purchase]);

    // Form State
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(getTodayDateString());
    const [mode, setMode] = useState<PaymentMode>('Bank Transfer');
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Derived State
    const totalPaidOnBill = useMemo(() => livePurchase.payments.reduce((sum, p) => sum + p.amount, 0), [livePurchase.payments]);
    const pendingOnBill = livePurchase.amount - totalPaidOnBill;
    
    const vendor = useMemo(() => state.vendors.find(v => v.id === livePurchase.vendorId), [state.vendors, livePurchase.vendorId]);
    const vendorName = vendor?.name || 'Unknown Vendor';

    // Calculate total vendor outstanding (Formula: opening + purchases - payments)
    const totalVendorOutstanding = useMemo(() => {
        if (!livePurchase.vendorId) return 0;
        const opening = vendor?.openingBalance || 0;
        
        const totalPurchased = state.purchases
            .filter(p => p.vendorId === livePurchase.vendorId)
            .reduce((sum, p) => sum + p.amount, 0);
            
        const totalPaid = state.purchases
            .filter(p => p.vendorId === livePurchase.vendorId)
            .flatMap(p => p.payments)
            .reduce((sum, pm) => sum + pm.amount, 0) +
            state.vendorPayments
            .filter(vp => vp.vendorId === livePurchase.vendorId)
            .reduce((sum, vp) => sum + vp.amount, 0);
            
        return opening + totalPurchased - totalPaid;
    }, [state.purchases, state.vendorPayments, vendor, livePurchase.vendorId]);

    // Set default amount to pending amount when switching to 'add' tab
    React.useEffect(() => {
        if (activeTab === 'add') {
            setAmount(String(pendingOnBill > 0 ? pendingOnBill.toFixed(2) : ''));
            setDate(getTodayDateString());
        }
    }, [activeTab, pendingOnBill]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const paymentAmount = parseFloat(amount) || 0;
        if (paymentAmount <= 0) {
            toast("Payment amount must be greater than zero.", "error");
            return;
        }

        if (paymentAmount > pendingOnBill + 1) { 
             toast("Note: Payment exceeds bill pending amount.", "info");
        }

        setIsSaving(true);
        
        const success = await addPaymentToPurchase(livePurchase.id, {
            date,
            amount: paymentAmount,
            mode,
            notes
        });
        
        setIsSaving(false);
        
        if (success) {
            setAmount('');
            setNotes('');
            setActiveTab('details'); 
        }
    };

    const handleDelete = async (paymentId: string) => {
        if (window.confirm('Are you sure you want to delete this payment?')) {
            await deletePaymentFromPurchase(livePurchase.id, paymentId);
        }
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:text-dark-text-primary";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Purchase Details & Payments`}
            subtitle={`Bill Ref: ${livePurchase.id.slice(0,8)}`}
            size="4xl"
            footer={
                <button onClick={onClose} className="bg-white dark:bg-dark-border border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-medium px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Close</button>
            }
        >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left: Summary Card */}
                <div className="md:col-span-1 space-y-4">
                    <div className="bg-gray-50 dark:bg-dark-card p-5 rounded-xl border border-border dark:border-dark-border shadow-sm">
                        <h3 className="text-[10px] font-black text-text-secondary dark:text-dark-text-secondary uppercase tracking-[0.2em] mb-4">Current Bill</h3>
                        
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-text-secondary dark:text-dark-text-secondary">Date</span>
                                <span className="font-medium dark:text-dark-text-primary">{formatDate(livePurchase.date)}</span>
                            </div>
                             <div className="flex justify-between">
                                <span className="text-text-secondary dark:text-dark-text-secondary">Vendor</span>
                                <span className="font-medium dark:text-dark-text-primary text-right truncate max-w-[120px]">{vendorName}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-text-secondary dark:text-dark-text-secondary">Material</span>
                                <span className="font-medium dark:text-dark-text-primary">{livePurchase.material}</span>
                            </div>
                            <hr className="border-border dark:border-dark-border" />
                             <div className="flex justify-between">
                                <span className="font-semibold dark:text-dark-text-primary">Bill Amount</span>
                                <span className="font-bold font-mono dark:text-dark-text-primary">{formatCurrency(livePurchase.amount)}</span>
                            </div>
                            <div className="flex justify-between text-positive dark:text-dark-positive">
                                <span>Paid on Bill</span>
                                <span className="font-bold font-mono">{formatCurrency(totalPaidOnBill)}</span>
                            </div>
                            <div className={`flex justify-between font-bold ${pendingOnBill > 0.01 ? 'text-negative dark:text-dark-negative' : 'text-text-secondary dark:text-dark-text-secondary'}`}>
                                <span>Bill Pending</span>
                                <span className="font-mono">{formatCurrency(Math.max(0, pendingOnBill))}</span>
                            </div>
                        </div>

                        <div className="mt-8 pt-4 border-t border-border dark:border-dark-border">
                             <h3 className="text-[10px] font-black text-text-secondary dark:text-dark-text-secondary uppercase tracking-[0.2em] mb-4">Total Vendor Standing</h3>
                             <div className="flex justify-between items-end">
                                <span className="text-xs text-text-secondary dark:text-dark-text-secondary">Overall Pending:</span>
                                <span className={`text-lg font-black font-mono ${totalVendorOutstanding > 0 ? 'text-negative' : 'text-positive'}`}>
                                    {formatCurrency(totalVendorOutstanding)}
                                </span>
                             </div>
                             <p className="text-[9px] text-text-secondary mt-1 italic">Inc. Opening Balance & all purchases.</p>
                        </div>

                         <div className="mt-6 pt-2">
                            <div className={`text-center px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                livePurchase.paymentStatus === 'Paid' ? 'bg-positive/10 text-positive' :
                                livePurchase.paymentStatus === 'Partially Paid' ? 'bg-warning/10 text-warning' :
                                'bg-negative/10 text-negative'
                            }`}>
                                Status: {livePurchase.paymentStatus}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: Tabs & Content */}
                <div className="md:col-span-2">
                    <div className="flex space-x-4 border-b border-border dark:border-dark-border mb-4">
                        <button 
                            onClick={() => setActiveTab('details')} 
                            className={`pb-2 px-1 text-sm font-bold uppercase tracking-widest transition-colors relative ${activeTab === 'details' ? 'text-primary dark:text-dark-primary' : 'text-text-secondary dark:text-dark-text-secondary'}`}
                        >
                            History
                            {activeTab === 'details' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary dark:bg-dark-primary rounded-t-full"></span>}
                        </button>
                         <button 
                            onClick={() => setActiveTab('add')} 
                            className={`pb-2 px-1 text-sm font-bold uppercase tracking-widest transition-colors relative ${activeTab === 'add' ? 'text-primary dark:text-dark-primary' : 'text-text-secondary dark:text-dark-text-secondary'}`}
                        >
                            Add Payout
                             {activeTab === 'add' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary dark:bg-dark-primary rounded-t-full"></span>}
                        </button>
                    </div>

                    {activeTab === 'details' ? (
                        <div className="overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
                            {livePurchase.payments.length === 0 ? (
                                <div className="text-center py-12 text-text-secondary dark:text-dark-text-secondary bg-gray-50 dark:bg-dark-card/30 rounded-2xl border border-dashed border-border dark:border-dark-border">
                                    <p className="font-medium">No payments recorded for this bill.</p>
                                    <button onClick={() => setActiveTab('add')} className="mt-2 text-primary dark:text-dark-primary text-sm font-bold hover:underline uppercase tracking-tighter">Add First Payout</button>
                                </div>
                            ) : (
                                <table className="w-full text-sm text-left">
                                    <thead className="text-[10px] text-text-secondary dark:text-dark-text-secondary uppercase tracking-widest bg-row-alt dark:bg-dark-row-alt sticky top-0">
                                        <tr>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3">Mode</th>
                                            <th className="px-4 py-3 text-right">Amount</th>
                                            <th className="px-4 py-3 text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border dark:divide-dark-border">
                                        {livePurchase.payments.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(p => (
                                            <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-dark-card/50 transition-colors group">
                                                <td className="px-4 py-4 dark:text-dark-text-primary">{formatDate(p.date)}</td>
                                                <td className="px-4 py-4">
                                                    <div className="font-bold dark:text-dark-text-primary">{p.mode}</div>
                                                    {p.notes && <div className="text-[10px] text-text-secondary dark:text-dark-text-secondary truncate max-w-[150px] italic">{p.notes}</div>}
                                                </td>
                                                <td className="px-4 py-4 text-right font-mono font-bold dark:text-dark-text-primary">{formatCurrency(p.amount)}</td>
                                                <td className="px-4 py-4 text-center">
                                                    <button onClick={() => handleDelete(p.id)} className="p-2 text-text-secondary hover:text-negative hover:bg-negative/10 rounded-full transition-all" title="Delete Payment">
                                                        <TrashIcon />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1">Payment Date</label>
                                    <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} required />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1">Amount (₹)</label>
                                    <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className={`${inputClasses} font-mono font-bold`} required />
                                </div>
                            </div>
                             <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1">Payment Mode</label>
                                <select value={mode} onChange={e => setMode(e.target.value as PaymentMode)} className={inputClasses}>
                                    {PAYMENT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1">Notes / Ref #</label>
                                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} placeholder="Cheque no, Transaction ID, etc." />
                            </div>
                            <div className="pt-2">
                                <button type="submit" disabled={isSaving} className="w-full bg-primary text-white font-black uppercase tracking-widest py-3 rounded-xl hover:bg-primary-hover shadow-glow-primary transition-all disabled:opacity-70 disabled:shadow-none">
                                    {isSaving ? <Spinner /> : 'Finalize Payout'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </Modal>
    );
};
