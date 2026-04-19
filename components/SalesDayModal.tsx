
import React, { useState, useMemo } from 'react';
import { AppStateHook, Sale } from '../types';
import { formatDate, formatCurrency, formatNumber } from '../utils/formatters';
import { Modal } from './Modal';
import { SalesModal } from './SalesModal';
import { ActionsMenu } from './ActionsMenu';
import { ConfirmationModal } from './ConfirmationModal';
import { toast } from '../utils/toast';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface SalesDayModalProps {
    isOpen: boolean;
    onClose: () => void;
    date: string;
    appState: AppStateHook;
    finishedGoodsStock: number;
}

export const SalesDayModal: React.FC<SalesDayModalProps> = ({ isOpen, onClose, date, appState, finishedGoodsStock }) => {
    const { state, deleteSales } = appState;
    const [isSalesModalOpen, setIsSalesModalOpen] = useState(false);
    const [editingSale, setEditingSale] = useState<Sale | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const daySales = useMemo(() => 
        state.sales.filter(s => s.date === date),
    [state.sales, date]);

    const totalRevenue = useMemo(() => 
        daySales.reduce((sum, s) => sum + s.amount, 0),
    [daySales]);

    const handleAdd = () => {
        setEditingSale(null);
        setIsSalesModalOpen(true);
    };

    const handleEdit = (sale: Sale) => {
        setEditingSale(sale);
        setIsSalesModalOpen(true);
        setActiveMenuId(null);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteSales([confirmDeleteId]);
            setConfirmDeleteId(null);
            toast('Sale deleted successfully', 'success');
        }
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title={`Sales for ${formatDate(date)}`} 
            size="4xl"
            footer={<button onClick={onClose} className="w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold uppercase tracking-widest py-3 px-12 rounded-xl hover:bg-primary-hover shadow-lg transition-all active:scale-95 text-xs">Done</button>}
        >
            <div className="space-y-6">
                <div className="flex justify-between items-center p-5 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border shadow-sm group hover:border-primary/30 transition-all">
                    <div>
                        <p className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1">Total Daily Revenue</p>
                        <p className="text-3xl font-bold font-mono text-text-primary dark:text-dark-text-primary tracking-tight">{formatCurrency(totalRevenue)}</p>
                    </div>
                    <button onClick={handleAdd} className="bg-primary hover:bg-primary-hover text-white font-bold py-2.5 px-5 rounded-xl shadow-md transition-all active:scale-95 text-[10px] uppercase tracking-widest">+ Add Sale</button>
                </div>

                <div className="overflow-hidden border border-border dark:border-dark-border rounded-2xl shadow-sm bg-white dark:bg-dark-content-area">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                            <tr>
                                <th className="px-6 py-4">Bill No</th>
                                <th className="px-6 py-4">Particulars</th>
                                <th className="px-6 py-4 text-right">Bricks</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                                <th className="px-6 py-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border">
                            {daySales.length > 0 ? daySales.map(sale => (
                                <tr key={sale.id} className="hover:bg-gray-50 dark:hover:bg-dark-row-alt/30 transition-colors group">
                                    <td className="px-6 py-4 font-mono text-text-muted dark:text-dark-text-secondary text-[11px] font-bold">{sale.billNo}</td>
                                    <td className="px-6 py-4 font-bold text-text-primary dark:text-dark-text-primary text-base">{sale.particulars}</td>
                                    <td className="px-6 py-4 text-right font-mono text-xs font-bold text-text-muted dark:text-dark-text-secondary">{sale.bricksSold ? formatNumber(sale.bricksSold, 0) : '-'}</td>
                                    <td className="px-6 py-4 text-right font-mono font-bold text-positive dark:text-dark-positive text-base">{formatCurrency(sale.amount)}</td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex justify-center">
                                            <ActionsMenu 
                                                isOpen={activeMenuId === sale.id}
                                                onToggle={() => setActiveMenuId(activeMenuId === sale.id ? null : sale.id)}
                                                onClose={() => setActiveMenuId(null)}
                                                items={[
                                                    { label: 'Edit', icon: <EditIcon />, action: () => handleEdit(sale) },
                                                    { type: 'divider' },
                                                    { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(sale.id), className: 'text-negative' }
                                                ]}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={5} className="px-6 py-16 text-center">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted dark:text-dark-text-secondary italic">No sales entries for this date.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modals triggered from within Day View */}
            {isSalesModalOpen && (
                <SalesModal 
                    isOpen={isSalesModalOpen} 
                    onClose={() => setIsSalesModalOpen(false)} 
                    appState={appState} 
                    saleToEdit={editingSale} 
                    finishedGoodsStock={finishedGoodsStock}
                    initialDate={date}
                />
            )}
            {confirmDeleteId && (
                <ConfirmationModal 
                    isOpen={!!confirmDeleteId} 
                    onClose={() => setConfirmDeleteId(null)} 
                    onConfirm={executeDelete} 
                    title="Delete Sale" 
                    variant="destructive"
                >
                    <p>Delete this transaction? This cannot be undone.</p>
                </ConfirmationModal>
            )}
        </Modal>
    );
};
