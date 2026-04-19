import React, { useState } from 'react';
import { Card } from '../components/Card';
import { AppStateHook, MaterialLedgers, FinishedGoods } from '../types';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { useCountUp } from '../hooks/useCountUp';
import { ProductionListView } from '../components/ProductionListView';
import { ProductionCalendarView } from '../components/ProductionCalendarView';
import { motion, AnimatePresence } from 'framer-motion';

const InventoryStatCard: React.FC<{ title: string; value: string; tooltip?: string; children?: React.ReactNode, valueClassName?: string, className?: string }> = ({ title, value, tooltip, children, valueClassName = '', className = '' }) => {
    return (
        <div className={`relative group p-5 bg-white dark:bg-dark-card/50 rounded-2xl border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-md transition-all duration-300 ${className}`}>
             <div className="flex items-center mb-1">
                <h3 className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-widest">{title}</h3>
                {tooltip && (
                    <div className="relative flex items-center ml-1.5 group/tooltip">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs hidden group-hover/tooltip:block bg-[#111827] text-white text-[10px] p-2 rounded-lg shadow-xl z-20 pointer-events-none">
                            {tooltip}
                        </div>
                    </div>
                )}
            </div>
            <p className={`text-2xl font-bold font-mono tracking-tight text-gray-900 dark:text-dark-text-primary ${valueClassName}`}>{value}</p>
            {children}
        </div>
    );
};

export const Production: React.FC<{ appState: AppStateHook; materialLedgers: MaterialLedgers; finishedGoods: FinishedGoods }> = ({ appState, materialLedgers, finishedGoods }) => {
    const [view, setView] = useState<'list' | 'calendar'>('list');
    const stockValueAnimated = useCountUp(finishedGoods.stockValue);

    const tabs = [
        { id: 'list', label: 'List View' },
        { id: 'calendar', label: 'Calendar View' }
    ];

    return (
        <div className="space-y-6">
            <Card title="Finished Goods Inventory">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <InventoryStatCard title="Total Produced" value={formatNumber(finishedGoods.produced, 0)} valueClassName="text-blue-600 dark:text-dark-text-primary" />
                    <InventoryStatCard title="Total Outflow" value={formatNumber(finishedGoods.sold + finishedGoods.damaged, 0)} valueClassName="text-amber-600 dark:text-dark-warning">
                        <div className="text-[10px] text-gray-500 dark:text-dark-text-secondary mt-1 space-y-0.5 font-bold uppercase tracking-widest">
                            <p>Sold: {formatNumber(finishedGoods.sold, 0)}</p>
                            <p>Damaged: {formatNumber(finishedGoods.damaged, 0)}</p>
                        </div>
                    </InventoryStatCard>
                    <InventoryStatCard title="Balance in Stock" value={formatNumber(finishedGoods.balance, 0)} valueClassName="text-emerald-600 dark:text-dark-positive" />
                    <InventoryStatCard title="Avg Cost / Brick" value={formatCurrency(finishedGoods.avgCostPerBrick)} valueClassName="text-gray-600 dark:text-dark-text-secondary" />
                </div>
                <div className="mt-4">
                    <InventoryStatCard 
                        title="Total Value of Stock"
                        value={formatCurrency(stockValueAnimated)}
                        className={`transition-all duration-300 ${finishedGoods.stockValue > 0 ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/50 border-rose-100'}`}
                        valueClassName={finishedGoods.stockValue > 0 ? 'text-emerald-600' : 'text-rose-600'}
                    />
                </div>
            </Card>

            <div className="flex justify-end">
                 <div className="relative p-1 bg-gray-100/80 dark:bg-dark-content-area rounded-xl border border-gray-100 dark:border-dark-border flex items-center space-x-0.5 h-10">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setView(tab.id as any)}
                            className={`relative px-5 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all h-8 ${
                                view === tab.id ? 'text-white' : 'text-gray-500 dark:text-dark-text-secondary hover:text-gray-900'
                            }`}
                        >
                            {view === tab.id && (
                                <motion.div
                                    layoutId="production-view-pill"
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
                        <ProductionListView appState={appState} materialLedgers={materialLedgers} finishedGoods={finishedGoods} />
                    ) : (
                        <ProductionCalendarView appState={appState} materialLedgers={materialLedgers} finishedGoods={finishedGoods} />
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};