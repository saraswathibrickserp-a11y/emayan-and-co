
import React, { useMemo, useState } from 'react';
import { Modal } from '../../components/Modal';
import { GovAppStateHook, Project, Ledger, LedgerExpense, MaterialPurchase, PlantLog, VehicleLog, OtherExpense, Commission, VehicleOwner } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { motion, AnimatePresence } from 'framer-motion';

interface LedgerEntryDetailsDialogProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    ledger: Ledger;
    onEdit: () => void;
    onDelete: () => void;
}

// Icons
const MaterialIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 8 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
const VehicleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v12c0 .6.4 1 1 1h8"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="16.5" cy="18.5" r="2.5"/></svg>;
const PlantIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const LedgerIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h10"/><path d="M6 12h12"/><path d="M6 18h12"/><path d="M4 4v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/></svg>;
const OtherIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const CommissionIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 22a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z"/></svg>;
const ChevronDown = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>;

export const LedgerEntryDetailsDialog: React.FC<LedgerEntryDetailsDialogProps> = ({ isOpen, onClose, appState, project, ledger, onEdit, onDelete }) => {
    const { state } = appState;
    
    // Aggregating data for the ledger date
    const data = useMemo(() => {
        const date = ledger.date.split('T')[0];
        const projectId = project.id;

        // 1. Site Ledger Expenses (Specific to this ledger entry)
        const siteExpenses = state.ledger_expenses.filter(e => 
            e.ledger_id === ledger.id || 
            (e.date.split('T')[0] === date && (!e.ledger_id || e.ledger_id === ''))
        );
        
        // 2. Materials
        const materialExpenses = state.material_purchases.filter(p => p.project_id === projectId && p.date.split('T')[0] === date);
        
        // 3. Vehicles
        const vehicleExpenses = state.vehicle_logs.filter(v => v.project_id === projectId && v.date.split('T')[0] === date);
        
        // 4. Plant
        const plantExpenses = state.plant_logs.filter(p => p.project_id === projectId && p.date.split('T')[0] === date);
        
        // 5. Other
        const otherExpenses = state.other_expenses.filter(o => o.project_id === projectId && o.date.split('T')[0] === date);
        
        // 6. Commissions
        const commissions = state.commissions.filter(c => c.project_id === projectId && c.date.split('T')[0] === date);

        // Totals
        const totals = {
            site: siteExpenses.reduce((s, i) => s + i.amount, 0),
            material: materialExpenses.reduce((s, i) => s + i.total_expenses, 0),
            vehicle: vehicleExpenses.reduce((s, i) => s + i.total_cost, 0),
            plant: plantExpenses.reduce((s, i) => s + i.total_cost, 0),
            other: otherExpenses.reduce((s, i) => s + i.amount, 0),
            commission: commissions.reduce((s, i) => s + i.amount, 0),
        };
        
        const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0);

        return {
            siteExpenses,
            materialExpenses,
            vehicleExpenses,
            plantExpenses,
            otherExpenses,
            commissions,
            totals,
            grandTotal
        };
    }, [state, ledger, project.id]);

    const supervisorName = useMemo(() => 
        state.supervisors.find(s => s.id === ledger.supervisor_id)?.name || 'N/A', 
    [state.supervisors, ledger.supervisor_id]);

    const vendorMap = useMemo(() => new Map(state.vendors.map(v => [v.id, v.vendor_name])), [state.vendors]);
    const materialMap = useMemo(() => new Map(state.material_master.map(m => [m.id, m.name])), [state.material_master]);
    const plantMap = useMemo(() => new Map(state.plant.map(p => [p.id, p])), [state.plant]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="" size="5xl" footer={<></>}>
            {/* Custom Header */}
            <div className="sticky top-0 z-10 bg-white dark:bg-dark-card pb-4 border-b border-gray-200 dark:border-gray-700 mb-6 -mt-6 -mx-6 px-6 pt-6 rounded-t-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <h2 className="text-2xl font-bold font-display text-gray-900 dark:text-white">{formatDate(ledger.date)}</h2>
                        <span className={`px-2 py-0.5 text-xs font-bold rounded-full uppercase ${ledger.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                            {ledger.status}
                        </span>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Supervisor: <span className="font-medium text-gray-700 dark:text-gray-300">{supervisorName}</span></p>
                </div>
                <div className="text-right bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">Total Daily Expenditure</p>
                    <p className="text-3xl font-bold font-mono text-gov-orange">{formatCurrency(data.grandTotal)}</p>
                </div>
            </div>

            <div className="space-y-6 pb-20">
                {/* 1. Ledger Expenses (Primary) */}
                <Section title="Site Ledger Expenses" count={data.siteExpenses.length} total={data.totals.site} icon={<LedgerIcon />} defaultOpen={true} totalLabel="Ledger Total">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {data.siteExpenses.map(item => (
                            <div key={item.id} className="p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="font-medium text-gray-800 dark:text-gray-200">{item.title}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.category}</p>
                                    </div>
                                    <span className="font-mono font-semibold text-gray-900 dark:text-white">{formatCurrency(item.amount)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>

                {/* 2. Materials */}
                {data.materialExpenses.length > 0 && (
                    <Section title="Material Purchases" count={data.materialExpenses.length} total={data.totals.material} icon={<MaterialIcon />}>
                        <div className="space-y-3">
                            {data.materialExpenses.map(item => (
                                <div key={item.id} className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div className="flex justify-between items-center mb-2">
                                        <h4 className="font-semibold text-gray-900 dark:text-white">{materialMap.get(item.material_id)}</h4>
                                        <span className="font-bold font-mono text-lg">{formatCurrency(item.total_expenses)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2 text-sm text-gray-600 dark:text-gray-400">
                                        <div><span className="text-xs text-gray-400 uppercase">Qty:</span> {formatNumber(item.quantity, 2)} {item.unit}</div>
                                        <div><span className="text-xs text-gray-400 uppercase">Rate:</span> {formatCurrency(item.price_per_unit)}</div>
                                        <div><span className="text-xs text-gray-400 uppercase">Supplier:</span> {vendorMap.get(item.supplier_id)}</div>
                                        {item.vehicle_rent > 0 && <div className="text-orange-600"><span className="text-xs text-orange-400 uppercase">Rent:</span> {formatCurrency(item.vehicle_rent)}</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {/* 3. Vehicles */}
                {data.vehicleExpenses.length > 0 && (
                    <Section title="Vehicle Logs" count={data.vehicleExpenses.length} total={data.totals.vehicle} icon={<VehicleIcon />}>
                        <div className="space-y-3">
                            {data.vehicleExpenses.map(item => (
                                <div key={item.id} className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div className="flex justify-between items-center mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded uppercase ${item.vehicle_type === VehicleOwner.OWN ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'}`}>{item.vehicle_type}</span>
                                            <h4 className="font-semibold text-gray-900 dark:text-white">{item.vehicle_name}</h4>
                                        </div>
                                        <span className="font-bold font-mono text-lg">{formatCurrency(item.total_cost)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2 text-sm text-gray-600 dark:text-gray-400">
                                        <div><span className="text-xs text-gray-400 uppercase">Hours:</span> {formatNumber(item.total_hours || 0, 1)} hrs</div>
                                        <div><span className="text-xs text-gray-400 uppercase">Reading:</span> {item.start_reading} - {item.end_reading}</div>
                                        <div><span className="text-xs text-gray-400 uppercase">Rate:</span> {formatCurrency(item.cost_per_hour || 0)}/hr</div>
                                        {item.advance_paid && item.advance_paid > 0 && <div className="text-orange-600"><span className="text-xs text-orange-400 uppercase">Adv:</span> {formatCurrency(item.advance_paid)}</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {/* 4. Plant */}
                {data.plantExpenses.length > 0 && (
                    <Section title="Plant & Equipment" count={data.plantExpenses.length} total={data.totals.plant} icon={<PlantIcon />}>
                        <div className="space-y-3">
                            {data.plantExpenses.map(item => {
                                const plant = plantMap.get(item.plant_id);
                                return (
                                    <div key={item.id} className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 flex justify-between items-center">
                                        <div>
                                            <p className="font-medium text-gray-900 dark:text-white">{plant?.name || 'Unknown'} <span className="text-xs text-gray-500">({plant?.code})</span></p>
                                            <p className="text-xs text-gray-500">{formatNumber(item.total_hours, 1)} hrs @ {formatCurrency(item.cost_per_hour)}/hr</p>
                                        </div>
                                        <span className="font-bold font-mono">{formatCurrency(item.total_cost)}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </Section>
                )}

                {/* 5. Other */}
                {data.otherExpenses.length > 0 && (
                    <Section title="Other Expenses" count={data.otherExpenses.length} total={data.totals.other} icon={<OtherIcon />}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {data.otherExpenses.map(item => (
                                <div key={item.id} className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div className="flex justify-between mb-1">
                                        <span className="font-medium text-gray-900 dark:text-white">{item.particulars}</span>
                                        <span className="font-bold font-mono">{formatCurrency(item.amount)}</span>
                                    </div>
                                    <div className="flex justify-end text-xs text-gray-500">
                                        <span>{vendorMap.get(item.vendor_id || '')}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {/* 6. Commissions */}
                {data.commissions.length > 0 && (
                    <Section title="Commissions" count={data.commissions.length} total={data.totals.commission} icon={<CommissionIcon />}>
                        <div className="space-y-2">
                            {data.commissions.map(item => (
                                <div key={item.id} className="p-3 bg-yellow-50 dark:bg-yellow-900/10 rounded-lg border border-yellow-100 dark:border-yellow-900/30 flex justify-between items-center">
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">{item.person_name} <span className="text-xs text-gray-500">({item.role})</span></p>
                                        <p className="text-xs text-gray-500">{item.description}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold font-mono text-gray-900 dark:text-white">{formatCurrency(item.amount)}</p>
                                        <span className="text-[10px] uppercase tracking-wide font-bold text-green-600">{item.status}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}
            </div>

            {/* Sticky Footer */}
            <div className="sticky bottom-0 z-10 bg-gray-100 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4 -mx-6 -mb-6 rounded-b-2xl flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex gap-4 overflow-x-auto max-w-full pb-1 md:pb-0">
                    <span>Material: <b className="text-gray-700 dark:text-gray-300">{formatCurrency(data.totals.material)}</b></span>
                    <span>Vehicle: <b className="text-gray-700 dark:text-gray-300">{formatCurrency(data.totals.vehicle)}</b></span>
                    <span>Plant: <b className="text-gray-700 dark:text-gray-300">{formatCurrency(data.totals.plant)}</b></span>
                    <span>Other: <b className="text-gray-700 dark:text-gray-300">{formatCurrency(data.totals.other)}</b></span>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                    <button onClick={onEdit} className="flex-1 md:flex-none bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-semibold py-2 px-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm">
                        Edit Ledger
                    </button>
                    <button onClick={onDelete} className="flex-1 md:flex-none bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-semibold py-2 px-4 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors shadow-sm">
                        Delete
                    </button>
                    <button onClick={onClose} className="flex-1 md:flex-none bg-gov-orange text-white font-semibold py-2 px-6 rounded-lg hover:opacity-90 transition-opacity shadow-md">
                        Close
                    </button>
                </div>
            </div>
        </Modal>
    );
};

const Section: React.FC<{ title: string; count: number; total: number; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; totalLabel?: string }> = ({ title, count, total, icon, children, defaultOpen = false, totalLabel = "Total" }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden bg-white dark:bg-dark-card shadow-sm">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isOpen ? 'bg-gov-orange text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'} transition-colors`}>
                        {icon}
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{count} items</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-xs text-gray-500 uppercase">{totalLabel}</p>
                        <p className="font-bold font-mono text-gray-900 dark:text-white">{formatCurrency(total)}</p>
                    </div>
                    <ChevronDown className={`text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </div>
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }} 
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                    >
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                            {children}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
