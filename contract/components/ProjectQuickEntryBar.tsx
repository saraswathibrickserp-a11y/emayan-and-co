
import React from 'react';
import { motion } from 'framer-motion';

// Simple SVG Icons matching the context
const LedgerIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h10"/><path d="M6 12h12"/><path d="M6 18h12"/><path d="M4 4v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/></svg>;
const MaterialIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>;
const PlantIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 12h20M7 7l10 10M17 7l-10 10"/></svg>; // Generic equipment gear/construct
const VehicleIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v12c0 .6.4 1 1 1h8"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="16.5" cy="18.5" r="2.5"/></svg>;
const ExpenseIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const CommissionIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z"/></svg>;
const BillIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const PlusSmall = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;

interface ProjectQuickEntryBarProps {
    onAddLedger: () => void;
    onAddMaterial: () => void;
    onAddPlantLog: () => void;
    onAddPlantExpense: () => void;
    onAddVehicleLog: () => void;
    onAddOtherExpense: () => void;
    onAddCommission: () => void;
    onAddBill: () => void;
}

export const ProjectQuickEntryBar: React.FC<ProjectQuickEntryBarProps> = ({
    onAddLedger, onAddMaterial, onAddPlantLog, onAddPlantExpense,
    onAddVehicleLog, onAddOtherExpense, onAddCommission, onAddBill
}) => {
    
    const actions = [
        { label: 'Ledger Entry', onClick: onAddLedger, icon: LedgerIcon, colorClass: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' },
        { label: 'Material', onClick: onAddMaterial, icon: MaterialIcon, colorClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' },
        { label: 'Plant Log', onClick: onAddPlantLog, icon: PlantIcon, colorClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' },
        { label: 'Plant Expense', onClick: onAddPlantExpense, icon: PlantIcon, colorClass: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20' },
        { label: 'Vehicle Log', onClick: onAddVehicleLog, icon: VehicleIcon, colorClass: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' },
        { label: 'Other Expense', onClick: onAddOtherExpense, icon: ExpenseIcon, colorClass: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20' },
        { label: 'Commission', onClick: onAddCommission, icon: CommissionIcon, colorClass: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20' },
        { label: 'Bill Entry', onClick: onAddBill, icon: BillIcon, colorClass: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-900/20' },
    ];

    return (
        <div className="w-full relative group">
            {/* Scrollable Container */}
            <div className="w-full overflow-x-auto no-scrollbar py-2 -my-2">
                <div className="flex items-center gap-3 min-w-max px-1">
                    {actions.map((action, idx) => {
                        const Icon = action.icon;
                        return (
                            <motion.button
                                key={idx}
                                onClick={action.onClick}
                                whileHover={{ scale: 1.02, y: -1 }}
                                whileTap={{ scale: 0.98 }}
                                className="flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-white dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700/50 shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200"
                            >
                                <span className={`p-1 rounded-full ${action.colorClass}`}>
                                    <PlusSmall className="w-3 h-3" />
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {/* <Icon className={`w-3.5 h-3.5 opacity-60 ${action.colorClass.split(' ')[0]}`} /> */}
                                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 whitespace-nowrap">
                                        {action.label}
                                    </span>
                                </div>
                            </motion.button>
                        );
                    })}
                </div>
            </div>
            
            {/* Fade effect on right for scroll indication if needed */}
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-gray-50 dark:from-[#111111] to-transparent pointer-events-none md:hidden"></div>
        </div>
    );
};
