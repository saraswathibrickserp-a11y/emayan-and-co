import React, { useMemo } from 'react';
import { BusinessSummary, BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralDashboardProps {
    summaries: BusinessSummary[];
}

const formatCurrency = (val: number): string => {
    if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
    if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
    return `₹${val.toFixed(0)}`;
};

const businessColors: Record<BusinessType, { bg: string; text: string; bar: string }> = {
    flyash: { bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-300', bar: 'bg-orange-500' },
    paver: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', bar: 'bg-blue-500' },
    contract: { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-300', bar: 'bg-purple-500' }
};

export const GeneralDashboard: React.FC<GeneralDashboardProps> = ({ summaries }) => {
    const totals = useMemo(() => {
        return summaries.reduce(
            (acc, s) => ({
                totalSales: acc.totalSales + s.totalSales,
                totalExpenses: acc.totalExpenses + s.totalExpenses,
                totalPurchases: acc.totalPurchases + s.totalPurchases,
                netProfit: acc.netProfit + s.netProfit
            }),
            { totalSales: 0, totalExpenses: 0, totalPurchases: 0, netProfit: 0 }
        );
    }, [summaries]);

    const maxSales = useMemo(() => Math.max(...summaries.map(s => s.totalSales), 1), [summaries]);

    return (
        <div className="space-y-6">
            {/* Overall KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 shadow-sm border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider font-medium">Total Revenue</p>
                    <p className="text-xl md:text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{formatCurrency(totals.totalSales)}</p>
                    <p className="text-[10px] text-text-muted dark:text-dark-text-inactive mt-1">Across all businesses</p>
                </div>
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 shadow-sm border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider font-medium">Total Expenses</p>
                    <p className="text-xl md:text-2xl font-bold text-red-600 dark:text-red-400 mt-1">{formatCurrency(totals.totalExpenses)}</p>
                    <p className="text-[10px] text-text-muted dark:text-dark-text-inactive mt-1">Including purchases</p>
                </div>
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 shadow-sm border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider font-medium">Net Profit</p>
                    <p className={`text-xl md:text-2xl font-bold mt-1 ${totals.netProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {formatCurrency(totals.netProfit)}
                    </p>
                    <p className="text-[10px] text-text-muted dark:text-dark-text-inactive mt-1">FlyAsh + Paver + Contract</p>
                </div>
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 shadow-sm border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider font-medium">Total Purchases</p>
                    <p className="text-xl md:text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{formatCurrency(totals.totalPurchases)}</p>
                    <p className="text-[10px] text-text-muted dark:text-dark-text-inactive mt-1">Material purchases</p>
                </div>
            </div>

            {/* Per Business Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {summaries.map((summary) => {
                    const colors = businessColors[summary.business];
                    return (
                        <div key={summary.business} className={`${colors.bg} rounded-xl p-5 border border-border dark:border-dark-border`}>
                            <div className="flex items-center gap-2 mb-4">
                                <div className={`w-3 h-3 rounded-full ${colors.bar}`}></div>
                                <h3 className={`text-sm font-bold uppercase tracking-wider ${colors.text}`}>{summary.label}</h3>
                            </div>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-text-secondary dark:text-dark-text-secondary">Revenue</span>
                                    <span className="text-sm font-semibold text-text-primary dark:text-dark-text-primary">{formatCurrency(summary.totalSales)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-text-secondary dark:text-dark-text-secondary">Expenses</span>
                                    <span className="text-sm font-semibold text-text-primary dark:text-dark-text-primary">{formatCurrency(summary.totalExpenses)}</span>
                                </div>
                                <div className="border-t border-border dark:border-dark-border pt-2 flex justify-between items-center">
                                    <span className="text-xs font-medium text-text-secondary dark:text-dark-text-secondary">Net Profit</span>
                                    <span className={`text-sm font-bold ${summary.netProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {formatCurrency(summary.netProfit)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Revenue Comparison Bar */}
            {summaries.length > 0 && (
                <div className="bg-white dark:bg-dark-card rounded-xl p-5 border border-border dark:border-dark-border">
                    <h3 className="text-sm font-bold text-text-primary dark:text-dark-text-primary mb-4 uppercase tracking-wider">Revenue Comparison</h3>
                    <div className="space-y-3">
                        {summaries.map((summary) => {
                            const colors = businessColors[summary.business];
                            const pct = maxSales > 0 ? (summary.totalSales / maxSales) * 100 : 0;
                            return (
                                <div key={summary.business} className="space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className={`font-medium ${colors.text}`}>{summary.label}</span>
                                        <span className="text-text-secondary dark:text-dark-text-secondary">{formatCurrency(summary.totalSales)}</span>
                                    </div>
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                                        <div className={`${colors.bar} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }}></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {summaries.length === 0 && (
                <Card title="Dashboard">
                    <p className="text-text-secondary dark:text-dark-text-secondary text-center py-8 text-sm">
                        No business data available. Add data in individual ERP modules to see aggregated insights.
                    </p>
                </Card>
            )}
        </div>
    );
};
