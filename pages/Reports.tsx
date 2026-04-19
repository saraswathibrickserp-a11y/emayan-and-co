import React, { useState } from 'react';
import { AppStateHook, FinishedGoods } from '../types';
import { DashboardCompare } from '../components/DashboardCompare';
import { ManagerOverview } from '../components/ManagerOverview';
import { DashboardOverview } from '../components/DashboardOverview';
import { motion, AnimatePresence } from 'framer-motion';

interface ReportsProps {
    appState: AppStateHook;
    finishedGoods: FinishedGoods;
    fullCostMetrics: { avgFullCostPerBrick: number };
}

type ReportTab = 'overview' | 'compare' | 'manager_overview';

export const Reports: React.FC<ReportsProps> = ({ appState, finishedGoods, fullCostMetrics }) => {
    const [view, setView] = useState<ReportTab>('manager_overview');

    const tabs: { id: ReportTab; label: string }[] = [
        { id: 'overview', label: 'Financials' },
        { id: 'manager_overview', label: 'Operations' },
        { id: 'compare', label: 'Comparison' }
    ];

    const renderContent = () => {
        switch (view) {
            case 'overview':
                return <DashboardOverview appState={appState} finishedGoods={finishedGoods} />;
            case 'manager_overview':
                return <ManagerOverview appState={appState} finishedGoods={finishedGoods} />;
            case 'compare':
                return <DashboardCompare appState={appState} />;
            default:
                return <DashboardOverview appState={appState} finishedGoods={finishedGoods} />;
        }
    };

    return (
        <div className="space-y-4 md:space-y-6 relative min-h-[400px]">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                     <h1 className="text-xl md:text-2xl font-display font-bold text-text-primary dark:text-dark-text-primary">Business Intelligence</h1>
                     <p className="text-text-secondary dark:text-dark-text-secondary text-xs md:text-sm">Strategic performance and financial analytics dashboard.</p>
                </div>
                <div className="relative p-1 bg-gray-100/80 dark:bg-dark-content-area rounded-xl border border-border dark:border-dark-border flex w-full sm:w-auto h-auto shadow-inner overflow-hidden">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setView(tab.id)}
                            className={`relative px-3 md:px-5 py-2 text-[10px] md:text-xs font-bold uppercase tracking-widest rounded-lg transition-all duration-200 flex-1 sm:flex-none ${
                                view === tab.id ? 'text-white' : 'text-text-muted dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary'
                            }`}
                        >
                            {view === tab.id && (
                                <motion.div
                                    layoutId="report-tab-pill"
                                    className="absolute inset-0 bg-primary dark:bg-dark-primary rounded-lg shadow-md z-0"
                                    transition={{ type: "spring", bounce: 0.1, duration: 0.3 }}
                                />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="relative">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={view}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="w-full"
                    >
                        {renderContent()}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
};