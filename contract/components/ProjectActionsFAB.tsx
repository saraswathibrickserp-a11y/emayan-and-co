import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Icons
const PlusIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const LedgerIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h10"/><path d="M6 12h12"/><path d="M6 18h12"/><path d="M4 4v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/></svg>;
const MaterialIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 8 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
const VehicleIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v12c0 .6.4 1 1 1h8"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="16.5" cy="18.5" r="2.5"/></svg>;
const BillIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;
const CommissionIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 22a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z"/></svg>;
const DocumentIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>;
const ExpenseIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;


interface ProjectActionsFABProps {
  onAddLedger: () => void;
  onAddMaterial: () => void;
  onAddVehicleLog: () => void;
  onAddOtherExpense: () => void;
  onAddBill: () => void;
  onAddCommission: () => void;
  onAddDocument: () => void;
}

const speedDialItems = [
  { label: 'Ledger', icon: <LedgerIcon className="w-6 h-6"/>, actionKey: 'onAddLedger' },
  { label: 'Material', icon: <MaterialIcon className="w-6 h-6"/>, actionKey: 'onAddMaterial' },
  { label: 'Vehicles', icon: <VehicleIcon className="w-6 h-6"/>, actionKey: 'onAddVehicleLog' },
  { label: 'Other Expense', icon: <ExpenseIcon className="w-6 h-6"/>, actionKey: 'onAddOtherExpense' },
  { label: 'Bill', icon: <BillIcon className="w-6 h-6"/>, actionKey: 'onAddBill' },
  { label: 'Commission', icon: <CommissionIcon className="w-6 h-6"/>, actionKey: 'onAddCommission' },
  { label: 'Document', icon: <DocumentIcon className="w-6 h-6"/>, actionKey: 'onAddDocument' },
] as const;


export const ProjectActionsFAB: React.FC<ProjectActionsFABProps> = (props) => {
    const [isOpen, setIsOpen] = useState(false);

    const fabVariants = {
        closed: { rotate: 0 },
        open: { rotate: 45 },
    };

    const itemVariants = {
        closed: { y: 20, opacity: 0, scale: 0.8 },
        open: { y: 0, opacity: 1, scale: 1 },
    };

    return (
        <div className="fixed bottom-8 right-8 z-40 flex flex-col items-center gap-4">
             <AnimatePresence>
                {isOpen && (
                     <motion.div
                        className="flex flex-col items-center gap-4"
                        initial="closed"
                        animate="open"
                        exit="closed"
                        variants={{
                            open: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
                            closed: { transition: { staggerChildren: 0.05, staggerDirection: -1 } }
                        }}
                    >
                        {speedDialItems.map((item, index) => (
                            <motion.div key={index} variants={itemVariants} className="flex items-center gap-3">
                                <span className="bg-white/80 dark:bg-black/50 backdrop-blur-md px-3 py-1 rounded-md text-sm font-semibold shadow-md">
                                    {item.label}
                                </span>
                                <button
                                    onClick={() => {
                                        props[item.actionKey]();
                                        setIsOpen(false);
                                    }}
                                    className="w-14 h-14 rounded-full bg-white dark:bg-gray-800 text-gov-black dark:text-white shadow-lg flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                                >
                                    {item.icon}
                                </button>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-16 h-16 rounded-full bg-gov-orange text-white shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity"
                aria-label={isOpen ? "Close actions menu" : "Open actions menu"}
                aria-expanded={isOpen}
            >
                <motion.div variants={fabVariants} animate={isOpen ? 'open' : 'closed'} transition={{ type: 'spring', stiffness: 400, damping: 20 }}>
                    <PlusIcon />
                </motion.div>
            </button>
        </div>
    );
};