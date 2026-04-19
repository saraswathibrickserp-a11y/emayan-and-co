
import React, { useState, useMemo } from 'react';
import { Modal } from './Modal';
import { AppStateHook, Vendor, Purchase, VendorPayment, PurchasePayment } from '../types';
import { GlobalVendor } from '../types-general';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { useCountUp } from '../hooks/useCountUp';
import { exportToCsv, exportToPdf, exportToXlsx } from '../utils/exporters';
import { generateVendorHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { AddVendorPaymentModal } from './AddVendorPaymentModal';
import { ConfirmationModal } from './ConfirmationModal';
import { ActionsMenu } from './ActionsMenu';
import { VendorDetailDrawer } from './VendorDetailDrawer';
import { VendorTransaction, VendorLedgerSummary, getVendorTransactions, filterTransactions } from '../utils/vendorLedgerUtils';

const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;

interface VendorLedgerViewProps {
    vendorId: string;
    appState: AppStateHook;
    onClose: () => void;
}

const StatCard: React.FC<{ title: string; value: number; color: string; subtext?: string }> = ({ title, value, color, subtext }) => {
    const animatedValue = useCountUp(value, 1000);
    return (
        <div className="p-4 bg-white/50 dark:bg-dark-card/50 rounded-xl border border-border dark:border-dark-border shadow-md">
            <h3 className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">{title}</h3>
            <p className={`text-2xl font-bold font-mono mt-1 ${color}`}>{formatCurrency(animatedValue)}</p>
            {subtext && <p className="text-[10px] text-text-secondary mt-1 uppercase tracking-tighter">{subtext}</p>}
        </div>
    );
};

export const VendorLedgerView: React.FC<VendorLedgerViewProps> = ({ vendorId, appState, onClose }) => {
    const { state, deletePurchases, deleteVendorPayments, deletePaymentFromPurchase } = appState;
    
    // Guard against null state
    if (!state) {
        return null;
    }
    
    const [isAddPaymentModalOpen, setIsAddPaymentModalOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [transactionToDelete, setTransactionToDelete] = useState<any | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
    
    const vendor = useMemo(() => state.vendors.find(v => v.id === vendorId), [state.vendors, vendorId]);
    
    // Convert Vendor to GlobalVendor for VendorDetailDrawer
    const globalVendor = useMemo((): GlobalVendor | null => {
        if (!vendor) return null;
        return {
            id: vendor.id,
            name: vendor.name,
            contactPerson: vendor.contactPerson,
            phone: vendor.phone,
            email: vendor.email,
            address: vendor.address,
            paymentTerms: vendor.paymentTerms,
            openingBalance: vendor.openingBalance,
            createdAt: new Date().toISOString(),
        };
    }, [vendor]);

    // Get transactions for VendorDetailDrawer
    const drawerTransactions = useMemo(() => {
        if (!vendor) return [];
        
        // 1. Purchases (Debits - money owed increases)
        const purchases = state.purchases
            .filter(p => p.vendorId === vendorId)
            .map(p => ({ type: 'debit' as const, date: p.date, data: p, amount: p.amount }));
        
        // 2. General Vendor Payments (Credits - money owed decreases)
        const generalPayments = state.vendorPayments
            .filter(p => p.vendorId === vendorId)
            .map(p => ({ type: 'credit' as const, date: p.date, data: p, amount: p.amount, subType: 'general' }));

        // 3. Purchase-Specific Payments (Credits)
        const specificPayments = state.purchases
            .filter(p => p.vendorId === vendorId)
            .flatMap(p => p.payments.map(pm => ({
                type: 'credit' as const,
                date: pm.date,
                data: pm,
                amount: pm.amount,
                subType: 'specific',
                purchaseRef: p.id
            })));
            
        const allTransactions = [...purchases, ...generalPayments, ...specificPayments].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        // Convert to VendorTransaction format
        let balance = vendor.openingBalance || 0;
        return allTransactions.map((t, index) => {
            if (t.type === 'debit') {
                balance += t.amount;
                return {
                    id: `purchase-${(t.data as any).id}`,
                    date: t.date,
                    type: 'purchase' as const,
                    business: 'flyash' as const,
                    reference: `PO-${(t.data as any).id.slice(0, 6).toUpperCase()}`,
                    debit: t.amount,
                    credit: 0,
                    balance,
                };
            } else {
                balance -= t.amount;
                return {
                    id: `payment-${(t.data as any).id}`,
                    date: t.date,
                    type: 'payment' as const,
                    business: 'flyash' as const,
                    reference: `PAY-${(t.data as any).id.slice(0, 6).toUpperCase()}`,
                    debit: 0,
                    credit: t.amount,
                    balance,
                };
            }
        });
    }, [state.purchases, state.vendorPayments, vendorId, vendor]);

    // Calculate summary for VendorDetailDrawer
    const drawerSummary = useMemo((): VendorLedgerSummary => {
        const totalPurchase = drawerTransactions.filter(t => t.type === 'purchase').reduce((sum, t) => sum + t.debit, 0);
        const totalPaid = drawerTransactions.filter(t => t.type === 'payment').reduce((sum, t) => sum + t.credit, 0);
        const pending = (vendor?.openingBalance || 0) + totalPurchase - totalPaid;
        
        return {
            vendorId,
            vendorName: vendor?.name || '',
            totalPurchase,
            totalPaid,
            pending,
            lastTransactionDate: drawerTransactions.length > 0 ? drawerTransactions[drawerTransactions.length - 1].date : undefined,
            businessBreakdown: {
                flyash: {
                    purchases: totalPurchase,
                    payments: totalPaid,
                    pending: pending
                },
                paver: { purchases: 0, payments: 0, pending: 0 },
                contract: { purchases: 0, payments: 0, pending: 0 },
            },
        };
    }, [drawerTransactions, vendor, vendorId]);

    const transactions = useMemo(() => {
        if (!vendor) return [];
        
        // 1. Purchases (Debits - money owed increases)
        const purchases = state.purchases
            .filter(p => p.vendorId === vendorId)
            .map(p => ({ type: 'debit' as const, date: p.date, data: p, amount: p.amount }));
        
        // 2. General Vendor Payments (Credits - money owed decreases)
        const generalPayments = state.vendorPayments
            .filter(p => p.vendorId === vendorId)
            .map(p => ({ type: 'credit' as const, date: p.date, data: p, amount: p.amount, subType: 'general' }));

        // 3. Purchase-Specific Payments (Credits)
        const specificPayments = state.purchases
            .filter(p => p.vendorId === vendorId)
            .flatMap(p => p.payments.map(pm => ({
                type: 'credit' as const,
                date: pm.date,
                data: pm,
                amount: pm.amount,
                subType: 'specific',
                purchaseRef: p.id
            })));
            
        return [...purchases, ...generalPayments, ...specificPayments].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [state.purchases, state.vendorPayments, vendorId, vendor]);

    const summary = useMemo(() => {
        const openingBalance = vendor?.openingBalance || 0;
        const totalPurchases = transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
        const totalPaid = transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
        return { openingBalance, totalPurchases, totalPaid, balance: openingBalance + totalPurchases - totalPaid };
    }, [transactions, vendor]);

    const handleExport = (format: 'xlsx' | 'pdf' | 'csv') => {
        if (!vendor) return;

        const headers = ['Date', 'Description', 'Details', 'Debit (₹)', 'Credit (₹)'];
        
        const dataRows = transactions.map(t => {
            if (t.type === 'debit') {
                const purchase = t.data as Purchase;
                return [
                    formatDate(purchase.date),
                    `Purchase (#${purchase.id.slice(0, 8)})`,
                    `${purchase.material} (${formatNumber(purchase.quantity, 2)} KG)`,
                    purchase.amount,
                    ''
                ];
            } else {
                const isSpecific = (t as any).subType === 'specific';
                const payment = t.data as (PurchasePayment | VendorPayment);
                const desc = isSpecific 
                    ? `Payment for Bill #${(t as any).purchaseRef.slice(0,8)}` 
                    : `Payment (On Account)`;
                
                return [
                    formatDate(payment.date),
                    desc,
                    `via ${payment.mode} ${payment.notes ? `(${payment.notes})` : ''}`,
                    '',
                    payment.amount
                ];
            }
        });

        const separatorRow = Array(headers.length).fill('');
        const totalRow = ['', 'GRAND TOTAL', '', summary.totalPurchases, summary.totalPaid];
        
        const summaryRows = [
            ['', 'Summary'],
            ['', 'Opening Balance', summary.openingBalance],
            ['', 'Total Purchases', summary.totalPurchases],
            ['', 'Total Paid', summary.totalPaid],
            ['', 'Current Outstanding', summary.balance],
        ].map(row => [...row, ...Array(headers.length - row.length).fill('')]);
        
        const finalData = [...dataRows, separatorRow, totalRow, separatorRow, ...summaryRows];

        // Format for display-oriented types (PDF, CSV)
        const displayFinalData = finalData.map(row => 
            row.map((cell, index) => {
                // If it's the Debit/Credit column and it's a number, format it
                if (index >= 3 && typeof cell === 'number') {
                    return formatCurrency(cell);
                }
                // Format the summary values as well
                if (row[1] === 'Summary' && index > 1 && typeof cell === 'number') {
                    return formatCurrency(cell);
                }
                return cell;
            })
        );
        
        const fileNamePrefix = `Vendor_Statement_${vendor.name.replace(/ /g, '_')}`;
        const reportTitle = `Vendor Statement of Account`;
        const currentProfile = state.settings.companyProfile;
        const headerInfo = generateVendorHeader(vendor.name, reportTitle, currentProfile);

        try {
            if (format === 'xlsx') {
                exportToXlsx(reportTitle, headers, finalData, `${fileNamePrefix}.xlsx`, headerInfo.excel);
            } else if (format === 'pdf') {
                exportToPdf(reportTitle, headers, displayFinalData, `${fileNamePrefix}.pdf`, currentProfile, headerInfo.pdf);
            } else if (format === 'csv') {
                exportToCsv(`${fileNamePrefix}.csv`, headers, displayFinalData, headerInfo.csv);
            }
            toast(`Exported as ${format.toUpperCase()} successfully!`, 'success');
        } catch (error) {
            console.error("Export error:", error);
            toast('Export failed.', 'error');
        }
    };

    const confirmDelete = async () => {
        if (!transactionToDelete) return;
        setIsDeleting(true);
        try {
            const t = transactionToDelete;
            if (t.type === 'debit') {
                await deletePurchases([t.data.id]);
            } else if (t.subType === 'general') {
                await deleteVendorPayments([t.data.id]);
            } else if (t.subType === 'specific') {
                await deletePaymentFromPurchase(t.purchaseRef, t.data.id);
            }
            toast('Transaction removed successfully', 'success');
        } catch (error) {
            console.error("Delete error:", error);
            toast('Failed to delete transaction', 'error');
        } finally {
            setIsDeleting(false);
            setTransactionToDelete(null);
        }
    };
    
    if (!vendor) return null;

    return (
        <>
            <Modal isOpen={true} onClose={onClose} title={`Vendor Ledger: ${vendor.name}`} size="6xl" footer={<></>}>
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <StatCard title="Opening Balance" value={summary.openingBalance} color="text-text-secondary dark:text-dark-text-secondary" subtext="Liability carried from before ERP" />
                        <StatCard title="Total Purchases" value={summary.totalPurchases} color="text-text-primary dark:text-dark-text-primary" />
                        <StatCard title="Total Paid" value={summary.totalPaid} color="text-positive dark:text-dark-positive" />
                        <StatCard title="Current Outstanding" value={summary.balance} color="text-negative dark:text-dark-negative" subtext="Total amount currently payable" />
                    </div>

                    <div className="flex justify-between items-center pt-4">
                        <h3 className="text-lg font-bold font-display">Transaction History</h3>
                        <div className="flex items-center gap-2">
                             <ExportVendorModal onExport={handleExport} />
                            <button onClick={() => setIsDetailDrawerOpen(true)} className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold py-2 px-4 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors text-sm">👁️ Full View</button>
                            <button onClick={() => setIsAddPaymentModalOpen(true)} className="bg-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors text-sm">+ Add General Payment</button>
                        </div>
                    </div>

                    <div className="overflow-y-auto max-h-[60vh] border border-border dark:border-dark-border rounded-lg">
                        <table className="w-full text-sm">
                            <thead className="bg-row-alt dark:bg-dark-row-alt sticky top-0 z-10 text-xs uppercase text-text-secondary dark:text-dark-text-secondary">
                                <tr>
                                    <th className="p-3 text-left font-semibold">Date</th>
                                    <th className="p-3 text-left font-semibold">Description</th>
                                    <th className="p-3 text-left font-semibold">Details</th>
                                    <th className="p-3 text-right font-semibold">Debit (₹)</th>
                                    <th className="p-3 text-right font-semibold">Credit (₹)</th>
                                    <th className="p-3 text-center font-semibold">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border dark:divide-dark-border">
                                {transactions.length > 0 ? transactions.map((t, i) => (
                                    <tr key={`${t.type}-${(t.data as any).id}-${i}`} className="group hover:bg-primary/10 dark:hover:bg-dark-primary/10 transition-colors">
                                        <td className="p-3 whitespace-nowrap font-medium">{formatDate(t.date)}</td>
                                        {t.type === 'debit' ? (
                                            <>
                                                <td className="p-3 font-semibold">Purchase (#{t.data.id.slice(0,8)})</td>
                                                <td className="p-3 text-text-secondary dark:text-dark-text-secondary">{(t.data as Purchase).material} ({formatNumber((t.data as Purchase).quantity, 0)} KG)</td>
                                                <td className="p-3 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(t.amount)}</td>
                                                <td className="p-3"></td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="p-3 font-semibold text-positive dark:text-dark-positive">
                                                    {(t as any).subType === 'specific' ? `Payment (Ref: #${(t as any).purchaseRef.slice(0,6)})` : 'Payment (On Account)'}
                                                </td>
                                                <td className="p-3 text-text-secondary dark:text-dark-text-secondary">
                                                    via {(t.data as any).mode} {(t.data as any).notes ? ` - ${(t.data as any).notes}` : ''}
                                                </td>
                                                <td className="p-3"></td>
                                                <td className="p-3 text-right font-mono font-bold text-positive dark:text-dark-positive">{formatCurrency(t.amount)}</td>
                                            </>
                                        )}
                                        <td className="p-3 text-center">
                                            <div className="hidden sm:flex justify-center">
                                                <button 
                                                    onClick={() => setTransactionToDelete(t)}
                                                    className="p-2 text-text-secondary hover:text-negative hover:bg-negative/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                                    title="Delete Transaction"
                                                >
                                                    <TrashIcon />
                                                </button>
                                            </div>
                                            <div className="sm:hidden">
                                                <ActionsMenu
                                                    items={[
                                                        { label: 'Delete Transaction', icon: <TrashIcon />, action: () => setTransactionToDelete(t), className: 'text-negative' }
                                                    ]}
                                                    isOpen={activeMenuId === `${t.type}-${(t.data as any).id}-${i}`}
                                                    onToggle={(e) => { 
                                                      e.stopPropagation(); 
                                                      setActiveMenuId(activeMenuId === `${t.type}-${(t.data as any).id}-${i}` ? null : `${t.type}-${(t.data as any).id}-${i}`); 
                                                    }}
                                                    onClose={() => setActiveMenuId(null)}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={6} className="p-8 text-center text-text-secondary">No transactions recorded for this vendor yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Modal>

            {isAddPaymentModalOpen && (
                <AddVendorPaymentModal
                    isOpen={isAddPaymentModalOpen}
                    onClose={() => setIsAddPaymentModalOpen(false)}
                    appState={appState}
                    vendor={vendor}
                    pendingAmount={summary.balance}
                />
            )}

            {transactionToDelete && (
                <ConfirmationModal
                    isOpen={!!transactionToDelete}
                    onClose={() => setTransactionToDelete(null)}
                    onConfirm={confirmDelete}
                    title="Delete Transaction?"
                    variant="destructive"
                    isConfirming={isDeleting}
                >
                    <p>This will remove the transaction from the vendor ledger and update all balances automatically.</p>
                </ConfirmationModal>
            )}

            {globalVendor && (
                <VendorDetailDrawer
                    isOpen={isDetailDrawerOpen}
                    onClose={() => setIsDetailDrawerOpen(false)}
                    vendor={globalVendor}
                    summary={drawerSummary}
                    transactions={drawerTransactions}
                />
            )}
        </>
    );
};

const ExportVendorModal: React.FC<{ onExport: (format: 'xlsx' | 'pdf' | 'csv') => void }> = ({ onExport }) => {
    const [isOpen, setIsOpen] = useState(false);
    
    const handleExport = (format: 'xlsx' | 'pdf' | 'csv') => {
        onExport(format);
        setIsOpen(false);
    };

    return (
        <>
            <button onClick={() => setIsOpen(true)} className="bg-white/50 dark:bg-dark-card/50 border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg hover:bg-gray-100/80 dark:hover:bg-dark-card/80 transition-all duration-300 text-sm">
                Export
            </button>
            <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Export Vendor Statement" size="sm" footer={<button onClick={() => setIsOpen(false)} className="bg-gray-200 dark:bg-gray-700 px-4 py-2 rounded-lg">Close</button>}>
                <div className="grid grid-cols-1 gap-3">
                    <button onClick={() => handleExport('pdf')} className="p-4 rounded-lg text-left bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-dark-border/50 transition-colors">PDF Statement</button>
                    <button onClick={() => handleExport('xlsx')} className="p-4 rounded-lg text-left bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-dark-border/50 transition-colors">Excel (XLSX)</button>
                    <button onClick={() => handleExport('csv')} className="p-4 rounded-lg text-left bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-dark-border/50 transition-colors">CSV Format</button>
                </div>
            </Modal>
        </>
    );
};
