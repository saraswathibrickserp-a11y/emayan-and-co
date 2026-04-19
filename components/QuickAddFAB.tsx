import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Page } from '../types';
import { useClickOutside } from '../hooks/useClickOutside';

interface QuickAddAction {
    id: string;
    label: string;
    icon: React.ReactNode;
    color: string;
    onClick: () => void;
    category: Page;
}

interface QuickAddFABProps {
    activePage: Page;
    onAddPurchase: () => void;
    onAddProduction: () => void;
    onAddSale: () => void;
    onAddExpense: () => void;
    onAddAttendance: () => void;
    onAddWorker?: () => void;
    onAddVendor?: () => void;
}

const Icons = {
    Purchase: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 8 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>,
    Production: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M6 21V7L12 4l6 3v14"/></svg>,
    Sale: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>,
    Expense: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>,
    Attendance: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>,
};

export const QuickAddFAB: React.FC<QuickAddFABProps> = (props) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const [selectedIndex, setSelectedIndex] = useState(0);

    useClickOutside(menuRef, () => setIsOpen(false));

    useEffect(() => {
        if (isOpen) {
            setSelectedIndex(0);
            const handleEsc = (e: KeyboardEvent) => {
                if (e.key === 'Escape') setIsOpen(false);
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelectedIndex(prev => (prev + 1) % sortedActions.length);
                }
                if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelectedIndex(prev => (prev - 1 + sortedActions.length) % sortedActions.length);
                }
                if (e.key === 'Enter') {
                    e.preventDefault();
                    sortedActions[selectedIndex].onClick();
                    setIsOpen(false);
                }
            };
            window.addEventListener('keydown', handleEsc);
            return () => window.removeEventListener('keydown', handleEsc);
        }
    }, [isOpen, selectedIndex]);

    const sortedActions = useMemo(() => {
        const actions: QuickAddAction[] = [
            { id: 'pur', label: 'Add Purchase', icon: <Icons.Purchase />, color: 'bg-blue-500', category: 'Inventory (Purchases)', onClick: props.onAddPurchase },
            { id: 'prod', label: 'Add Production', icon: <Icons.Production />, color: 'bg-primary', category: 'Production', onClick: props.onAddProduction },
            { id: 'sale', label: 'Add Sale', icon: <Icons.Sale />, color: 'bg-positive', category: 'Sales', onClick: props.onAddSale },
            { id: 'exp', label: 'Add Expense', icon: <Icons.Expense />, color: 'bg-negative', category: 'Expenses', onClick: props.onAddExpense },
            { id: 'att', label: 'Add Attendance', icon: <Icons.Attendance />, color: 'bg-warning', category: 'Attendance', onClick: props.onAddAttendance },
        ];

        // Intelligent ordering: Current page first
        return [...actions].sort((a, b) => {
            if (a.category === props.activePage) return -1;
            if (b.category === props.activePage) return 1;
            return 0;
        });
    }, [props, props.activePage]);

    return (
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end">
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Overlay */}
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[-1]"
                            onClick={() => setIsOpen(false)}
                        />
                        
                        {/* Menu */}
                        <motion.div
                            ref={menuRef}
                            initial={{ opacity: 0, y: 20, scale: 0.9, originY: 'bottom', originX: 'right' }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 20, scale: 0.9 }}
                            className="mb-4 bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-3xl shadow-2xl overflow-hidden w-64 md:w-72"
                        >
                            <div className="p-3 bg-gray-50 dark:bg-black/20 border-b border-border dark:border-dark-border">
                                <p className="text-[10px] font-black text-text-secondary uppercase tracking-[0.2em] ml-2">Quick Add Action</p>
                            </div>
                            <div className="p-2 space-y-1">
                                {sortedActions.map((action, idx) => {
                                    const isTarget = action.category === props.activePage;
                                    const isSelected = selectedIndex === idx;
                                    return (
                                        <button
                                            key={action.id}
                                            onClick={() => { action.onClick(); setIsOpen(false); }}
                                            onMouseEnter={() => setSelectedIndex(idx)}
                                            className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all group ${
                                                isSelected ? 'bg-primary text-white shadow-lg scale-[1.02]' : 'hover:bg-gray-100 dark:hover:bg-dark-border/40 text-text-primary dark:text-dark-text-primary'
                                            }`}
                                        >
                                            <div className={`p-2 rounded-xl transition-colors ${
                                                isSelected ? 'bg-white/20' : `${action.color} text-white`
                                            }`}>
                                                {action.icon}
                                            </div>
                                            <div className="flex-1 text-left">
                                                <p className="text-sm font-bold leading-none">{action.label}</p>
                                                {isTarget && !isSelected && (
                                                    <p className="text-[9px] font-black uppercase text-primary mt-1 tracking-tighter">Current Section</p>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <span className="text-[10px] font-black opacity-60">↵</span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="p-2 bg-gray-50/50 dark:bg-black/10 border-t border-border dark:border-dark-border flex justify-between px-4 py-2">
                                <span className="text-[8px] font-black uppercase text-text-secondary">↑↓ Navigate</span>
                                <span className="text-[8px] font-black uppercase text-text-secondary">Esc Close</span>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Main FAB */}
            <motion.button
                onClick={() => setIsOpen(!isOpen)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`relative h-14 w-14 md:h-16 md:w-16 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 overflow-hidden ${
                    isOpen ? 'bg-secondary dark:bg-white text-white dark:text-black rotate-[135deg]' : 'bg-primary text-white hover:shadow-glow-primary'
                }`}
                title="Quick Add (Press +)"
                aria-label="Open quick add menu"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 md:h-10 md:w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                
                {/* Tooltip on hover */}
                {!isOpen && (
                    <div className="absolute top-0 left-0 w-full h-full group">
                        <div className="absolute bottom-full right-0 mb-3 hidden group-hover:block bg-secondary text-white text-[10px] font-bold py-1.5 px-3 rounded-lg whitespace-nowrap shadow-xl border border-white/10">
                            Quick Add (Press +)
                        </div>
                    </div>
                )}
            </motion.button>
        </div>
    );
};