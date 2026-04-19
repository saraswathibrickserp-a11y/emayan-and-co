import React, { useState, useMemo } from 'react';
import { Modal } from './Modal';
import { AppStateHook, Sale } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { SalesModal } from './SalesModal';
import { useCountUp } from '../hooks/useCountUp';
import { exportToCsv, exportToPdf, exportToXlsx } from '../utils/exporters';
import { generateCustomerHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';

interface CustomerDetailViewProps {
    customerName: string;
    appState: AppStateHook;
    onClose: () => void;
    finishedGoodsStock: number;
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

export const CustomerDetailView: React.FC<CustomerDetailViewProps> = ({ customerName, appState, onClose, finishedGoodsStock }) => {
    const { state } = appState;
    const [isAddSaleModalOpen, setIsAddSaleModalOpen] = useState(false);
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });
    
    const customerSales = useMemo(() => {
        return state.sales
            .filter(s => (s.particulars || '').trim().toLowerCase() === customerName.trim().toLowerCase())
            .sort((a, b) => {
                if (sort.key === 'date') {
                    return sort.order === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
                }
                const valA = (a as any)[sort.key] || 0;
                const valB = (b as any)[sort.key] || 0;
                if (typeof valA === 'number' && typeof valB === 'number') {
                    return sort.order === 'asc' ? valA - valB : valB - valA;
                }
                return 0;
            });
    }, [state.sales, customerName, sort]);
    
    const summary = useMemo(() => {
        // Find the earliest sale to extract the opening balance (Previous Due)
        const sortedByDate = [...customerSales].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const openingBalance = sortedByDate[0]?.previousBalance || 0;
        
        const totalBilled = customerSales.reduce((sum, s) => sum + s.amount, 0);
        const totalPaid = customerSales.flatMap(s => s.payments).reduce((sum, p) => sum + p.amount, 0);
        return { openingBalance, totalBilled, totalPaid, balance: openingBalance + totalBilled - totalPaid };
    }, [customerSales]);
    
    const handleSort = (key: string) => {
        setSort(prev => ({ key, order: prev.key === key && prev.order === 'desc' ? 'asc' : 'desc' }));
    };

    const handleExport = (format: 'xlsx' | 'pdf' | 'csv') => {
        const headers = ['Date', 'Description', 'Details', 'Debit (₹)', 'Credit (₹)'];

        const dataRows = customerSales.flatMap(s => {
            const saleRow: (string | number)[] = [
                formatDate(s.date),
                `Sale (Bill: ${s.billNo})`,
                s.bricksSold ? `${formatNumber(s.bricksSold || 0, 0)} bricks @ ${formatCurrency(s.pricePerBrick || 0)}` : 'Misc. Sale',
                s.amount,
                ''
            ];

            const paymentRows = s.payments.map(p => ([
                formatDate(p.date),
                `  ↳ Payment via ${p.mode}`,
                p.notes || '—',
                '',
                p.amount
            ]));

            return [saleRow, ...paymentRows];
        });

        const separatorRow = Array(headers.length).fill('');
        const totalRow = ['', 'GRAND TOTAL', '', summary.totalBilled, summary.totalPaid];
        
        const summaryRows = [
            ['', 'Summary'],
            ['', 'Opening Due', summary.openingBalance],
            ['', 'Total Billed', summary.totalBilled],
            ['', 'Total Paid', summary.totalPaid],
            ['', 'Balance Due', summary.balance],
        ].map(row => [...row, ...Array(headers.length - row.length).fill('')]);

        const finalData = [...dataRows, separatorRow, totalRow, separatorRow, ...summaryRows];
        const displayFinalData = finalData.map(row => 
            row.map((cell, index) => {
                if (index >= 3 && typeof cell === 'number') return formatCurrency(cell);
                if (row[1] === 'Summary' && index > 1 && typeof cell === 'number') return formatCurrency(cell);
                return cell;
            })
        );
        
        const fileNamePrefix = `Statement_${customerName.replace(/ /g, '_')}`;
        const reportTitle = `Statement of Account`;
        const currentProfile = state.settings.companyProfile;
        const headerInfo = generateCustomerHeader(customerName, reportTitle, currentProfile);

        try {
            if (format === 'xlsx') exportToXlsx(reportTitle, headers, finalData, `${fileNamePrefix}.xlsx`, headerInfo.excel);
            if (format === 'pdf') exportToPdf(reportTitle, headers, displayFinalData, `${fileNamePrefix}.pdf`, currentProfile, headerInfo.pdf);
            if (format === 'csv') exportToCsv(`${fileNamePrefix}.csv`, headers, displayFinalData, headerInfo.csv);
            toast(`Exported as ${format.toUpperCase()} successfully!`, 'success');
        } catch (error) {
            console.error("Export error:", error);
            toast('Export failed.', 'error');
        }
    };
    
    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => (
        sort.key === sortKey ? (sort.order === 'asc' ? ' ▲' : ' ▼') : null
    );

    return (
        <>
            <Modal isOpen={true} onClose={onClose} title={`Customer Ledger: ${customerName}`} size="6xl" footer={<></>}>
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <StatCard title="Opening Due" value={summary.openingBalance} color="text-text-secondary dark:text-dark-text-secondary" subtext="Balance from before system start" />
                        <StatCard title="Total Billed" value={summary.totalBilled} color="text-text-primary dark:text-dark-text-primary" />
                        <StatCard title="Total Paid" value={summary.totalPaid} color="text-positive dark:text-dark-positive" />
                        <StatCard title="Current Balance" value={summary.balance} color="text-negative dark:text-dark-negative" subtext="Total outstanding receivable" />
                    </div>

                    <div className="flex justify-between items-center pt-4">
                        <h3 className="text-lg font-bold font-display">Transaction History</h3>
                        <div className="flex items-center gap-2">
                            <ExportCustomerModal onExport={handleExport} />
                            <button onClick={() => setIsAddSaleModalOpen(true)} className="bg-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors text-sm">+ Add Sale</button>
                        </div>
                    </div>

                    <div className="overflow-y-auto max-h-[60vh] border border-border dark:border-dark-border rounded-lg">
                        <table className="w-full text-sm">
                            <thead className="bg-row-alt dark:bg-dark-row-alt sticky top-0 z-10 text-xs uppercase text-text-secondary dark:text-dark-text-secondary">
                                <tr>
                                    <th className="p-3 text-left font-semibold cursor-pointer" onClick={() => handleSort('date')}>Date<SortIndicator sortKey="date" /></th>
                                    <th className="p-3 text-left font-semibold">Description</th>
                                    <th className="p-3 text-left font-semibold">Details</th>
                                    <th className="p-3 text-right font-semibold cursor-pointer" onClick={() => handleSort('amount')}>Debit (₹)<SortIndicator sortKey="amount" /></th>
                                    <th className="p-3 text-right font-semibold">Credit (₹)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border dark:divide-dark-border">
                                {customerSales.length > 0 ? customerSales.flatMap(sale => {
                                    const saleRow = (
                                        <tr key={sale.id} className="bg-gray-50 dark:bg-dark-row-alt font-semibold hover:bg-primary/10 dark:hover:bg-dark-primary/10">
                                            <td className="p-3 whitespace-nowrap">{formatDate(sale.date)}</td>
                                            <td className="p-3">Sale (Bill: {sale.billNo})</td>
                                            <td className="p-3 text-text-secondary dark:text-dark-text-secondary font-normal">{sale.bricksSold ? `${formatNumber(sale.bricksSold || 0, 0)} bricks @ ${formatCurrency(sale.pricePerBrick || 0)}` : 'Misc. Sale'}</td>
                                            <td className="p-3 text-right font-mono">{formatCurrency(sale.amount)}</td>
                                            <td className="p-3 text-right font-mono"></td>
                                        </tr>
                                    );
                                    
                                    const paymentRows = sale.payments.map(p => (
                                        <tr key={p.id} className="hover:bg-primary/10 dark:hover:bg-dark-primary/10">
                                            <td className="p-2 pl-6 whitespace-nowrap">{formatDate(p.date)}</td>
                                            <td colSpan={2} className="p-2 pl-6 text-text-secondary dark:text-dark-text-secondary">
                                                ↳ Payment via {p.mode}
                                                {p.notes && <span className="block text-xs italic opacity-70">{p.notes}</span>}
                                            </td>
                                            <td className="p-2 text-right font-mono"></td>
                                            <td className="p-2 text-right font-mono text-positive dark:text-dark-positive">{formatCurrency(p.amount)}</td>
                                        </tr>
                                    ));

                                    return [saleRow, ...paymentRows];
                                }) : (
                                    <tr>
                                        <td colSpan={5} className="p-8 text-center text-text-secondary">No sales recorded for this customer yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Modal>
            
            {isAddSaleModalOpen && (
                <SalesModal
                    isOpen={isAddSaleModalOpen}
                    onClose={() => setIsAddSaleModalOpen(false)}
                    appState={appState}
                    finishedGoodsStock={finishedGoodsStock}
                    defaultParticulars={customerName}
                />
            )}
        </>
    );
};

const ExportCustomerModal: React.FC<{ onExport: (format: 'xlsx' | 'pdf' | 'csv') => void }> = ({ onExport }) => {
    const [isOpen, setIsOpen] = useState(false);
    const handleExport = (format: 'xlsx' | 'pdf' | 'csv') => { onExport(format); setIsOpen(false); };
    return (
        <>
            <button onClick={() => setIsOpen(true)} className="bg-white/50 dark:bg-dark-card/50 border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg hover:bg-gray-100/80 dark:hover:bg-dark-card/80 transition-all duration-300 text-sm shadow-sm flex items-center gap-2">
                Export
            </button>
            <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Export Customer Statement" size="sm" footer={<button onClick={() => setIsOpen(false)} className="bg-gray-200 dark:bg-gray-700 px-4 py-2 rounded-lg">Close</button>}>
                <div className="grid grid-cols-1 gap-3">
                    <button onClick={() => handleExport('pdf')} className="p-4 rounded-lg text-left bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-dark-border/50">PDF Statement</button>
                    <button onClick={() => handleExport('xlsx')} className="p-4 rounded-lg text-left bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-dark-border/50">Excel (XLSX)</button>
                    <button onClick={() => handleExport('csv')} className="p-4 rounded-lg text-left bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-dark-border/50">CSV Data</button>
                </div>
            </Modal>
        </>
    );
};
