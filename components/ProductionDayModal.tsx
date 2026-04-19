
import React, { useState, useMemo } from 'react';
import { AppStateHook, ProductionRun, MaterialLedgers } from '../types';
import { formatDate, formatCurrency, formatNumber } from '../utils/formatters';
import { Modal } from './Modal';
import { ProductionModal } from './ProductionModal';
import { ActionsMenu } from './ActionsMenu';
import { ConfirmationModal } from './ConfirmationModal';
import { toast } from '../utils/toast';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProductionDayModalProps {
    isOpen: boolean;
    onClose: () => void;
    date: string;
    appState: AppStateHook;
    materialLedgers: MaterialLedgers;
}

export const ProductionDayModal: React.FC<ProductionDayModalProps> = ({ isOpen, onClose, date, appState, materialLedgers }) => {
    const { state, deleteProductionRuns } = appState;
    const [isProductionModalOpen, setIsProductionModalOpen] = useState(false);
    const [editingRun, setEditingRun] = useState<ProductionRun | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const dayRuns = useMemo(() => 
        state.productionRuns.filter(r => r.date === date),
    [state.productionRuns, date]);

    const totalDayBricks = useMemo(() => 
        dayRuns.reduce((sum, r) => sum + r.bricksProduced, 0),
    [dayRuns]);

    const totalDayCost = useMemo(() => 
        dayRuns.reduce((sum, r) => sum + r.totalMaterialCost, 0),
    [dayRuns]);

    const handleAdd = () => {
        setEditingRun(null);
        setIsProductionModalOpen(true);
    };

    const handleEdit = (run: ProductionRun) => {
        setEditingRun(run);
        setIsProductionModalOpen(true);
        setActiveMenuId(null);
    };

    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };

    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteProductionRuns([confirmDeleteId]);
            setConfirmDeleteId(null);
            toast('Production run deleted', 'success');
        }
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title={`Production for ${formatDate(date)}`} 
            size="4xl"
            footer={<button onClick={onClose} className="w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold uppercase tracking-widest py-3 px-12 rounded-xl hover:bg-primary-hover shadow-lg transition-all active:scale-95 text-xs">Done</button>}
        >
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-5 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border shadow-sm flex justify-between items-center group hover:border-primary/30 transition-all">
                        <div>
                            <p className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1">Bricks Produced</p>
                            <p className="text-3xl font-bold font-mono text-text-primary dark:text-dark-text-primary tracking-tight">{formatNumber(totalDayBricks, 0)}</p>
                        </div>
                        <button onClick={handleAdd} className="bg-primary hover:bg-primary-hover text-white font-bold py-2.5 px-5 rounded-xl shadow-md transition-all active:scale-95 text-[10px] uppercase tracking-widest">+ Add Entry</button>
                    </div>
                    <div className="p-5 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border shadow-sm group hover:border-warning/30 transition-all">
                        <p className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1">Total Material Cost</p>
                        <p className="text-3xl font-bold font-mono text-text-primary dark:text-dark-text-primary tracking-tight">{formatCurrency(totalDayCost)}</p>
                    </div>
                </div>

                <div className="overflow-hidden border border-border dark:border-dark-border rounded-2xl shadow-sm bg-white dark:bg-dark-content-area">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                            <tr>
                                <th className="px-6 py-4">Time/Ref</th>
                                <th className="px-6 py-4 text-right">Bricks</th>
                                <th className="px-6 py-4 text-right">Material Cost</th>
                                <th className="px-6 py-4 text-right">Avg Cost</th>
                                <th className="px-6 py-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border">
                            {dayRuns.length > 0 ? dayRuns.map(run => (
                                <tr key={run.id} className="hover:bg-gray-50 dark:hover:bg-dark-row-alt/30 transition-colors group">
                                    <td className="px-6 py-4 font-mono text-text-muted dark:text-dark-text-secondary text-[11px] font-bold">#{run.id.slice(-6).toUpperCase()}</td>
                                    <td className="px-6 py-4 text-right font-bold text-text-primary dark:text-dark-text-primary text-base">{formatNumber(run.bricksProduced, 0)}</td>
                                    <td className="px-6 py-4 text-right font-mono text-warning dark:text-dark-warning font-bold">{formatCurrency(run.totalMaterialCost)}</td>
                                    <td className="px-6 py-4 text-right font-mono text-text-muted dark:text-dark-text-secondary font-bold text-xs">{formatCurrency(run.totalMaterialCost / run.bricksProduced)}</td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex justify-center">
                                            <ActionsMenu 
                                                isOpen={activeMenuId === run.id}
                                                onToggle={() => setActiveMenuId(activeMenuId === run.id ? null : run.id)}
                                                onClose={() => setActiveMenuId(null)}
                                                items={[
                                                    { label: 'Edit', icon: <EditIcon />, action: () => handleEdit(run) },
                                                    { type: 'divider' },
                                                    { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(run.id), className: 'text-negative' }
                                                ]}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={5} className="px-6 py-16 text-center">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted dark:text-dark-text-secondary italic">No production runs recorded for this date.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isProductionModalOpen && (
                <ProductionModal 
                    isOpen={isProductionModalOpen} 
                    onClose={() => setIsProductionModalOpen(false)} 
                    appState={appState} 
                    runToEdit={editingRun} 
                    materialLedgers={materialLedgers}
                    initialDate={date}
                />
            )}
            {confirmDeleteId && (
                <ConfirmationModal 
                    isOpen={!!confirmDeleteId} 
                    onClose={() => setConfirmDeleteId(null)} 
                    onConfirm={executeDelete} 
                    title="Delete Production Run" 
                    variant="destructive"
                >
                    <p>Delete this production run? Inventory consumed will be restored.</p>
                </ConfirmationModal>
            )}
        </Modal>
    );
};
