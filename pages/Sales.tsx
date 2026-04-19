import React, { useState } from 'react';
import { AppStateHook, FinishedGoods } from '../types';
import { SalesListView } from '../components/SalesListView';
import { SalesCalendarView } from '../components/SalesCalendarView';
import { motion, AnimatePresence } from 'framer-motion';

interface SalesProps {
    appState: AppStateHook;
    finishedGoods: FinishedGoods;
}

export const Sales: React.FC<SalesProps> = ({ appState, finishedGoods }) => {
    const [view, setView] = useState<'list' | 'calendar'>('list');

    const tabs = [
        { id: 'list', label: 'List View' },
        { id: 'calendar', label: 'Calendar View' }
    ];

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <div className="relative p-1 bg-gray-100/80 dark:bg-dark-content-area rounded-xl border border-border dark:border-dark-border flex items-center space-x-0.5 h-10">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setView(tab.id as any)}
                            className={`relative px-5 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-all h-8 ${
                                view === tab.id ? 'text-white' : 'text-text-muted dark:text-dark-text-secondary hover:text-text-primary'
                            }`}
                        >
                            {view === tab.id && (
                                <motion.div
                                    layoutId="sales-view-pill"
                                    className="absolute inset-0 bg-primary dark:bg-dark-primary rounded-md shadow-sm"
                                    transition={{ type: "spring", bounce: 0.1, duration: 0.35 }}
                                />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={view}
                    initial={{ opacity: 0, scale: 0.99 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.99 }}
                    transition={{ duration: 0.15 }}
                >
                    {view === 'list' ? (
                        <SalesListView appState={appState} finishedGoods={finishedGoods} />
                    ) : (
                        <SalesCalendarView appState={appState} finishedGoods={finishedGoods} />
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};