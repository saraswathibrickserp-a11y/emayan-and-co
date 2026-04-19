import React, { useMemo, useState } from 'react';
import { Project, GovAppStateHook, ProjectTab, BillStatus } from '../../types';
import { formatCurrency, formatNumber, toYYYYMMDD, formatDate } from '../../../utils/formatters';
import { motion } from 'framer-motion';
import { useCountUp } from '../../../hooks/useCountUp';
import { BudgetSlider } from '../../components/BudgetSlider';

interface ProjectOverviewProps {
    project: Project;
    appState: GovAppStateHook;
    setActiveTab: (tab: ProjectTab) => void;
}

const KPICard: React.FC<{ title: string; value: number; isCurrency?: boolean; colorClass?: string; bgClass?: string }> = ({ title, value, isCurrency = true, colorClass = 'text-gov-black dark:text-white', bgClass = 'bg-gray-50 dark:bg-gray-900/50' }) => {
    const animatedValue = useCountUp(value, 1500);
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-6 rounded-2xl border border-gray-100 dark:border-gray-800 ${bgClass}`}
        >
            <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-3">{title}</h3>
            <p className={`text-3xl font-black font-mono truncate ${colorClass}`}>
                {isCurrency ? formatCurrency(animatedValue) : formatNumber(animatedValue, 0)}
            </p>
        </motion.div>
    );
};

export const ProjectOverview: React.FC<ProjectOverviewProps> = ({ project, appState, setActiveTab }) => {
    const { state, getProjectFinancialSummary, getPNLDataForProject } = appState;
    const [startDate, setStartDate] = useState(project.start_date);
    const [endDate, setEndDate] = useState(toYYYYMMDD(new Date()));

    const data = useMemo(() => {
        const isInPeriod = (date: string) => {
            const d = date.split('T')[0];
            return d >= startDate && d <= endDate;
        };
        const financialSummary = getProjectFinancialSummary(project.id) || { remainingBalance: 0, expensePercentage: 0, expenseBreakdown: {}, contract_estimate: 0, totalExpenses: 0 };
        const { remainingBalance, expensePercentage, expenseBreakdown, contract_estimate, totalExpenses: lifetimeTotalExpenses } = financialSummary;
        const periodBills = state.bills.filter(b => b.project_id === project.id && isInPeriod(b.bill_date));
        const totalBilled = periodBills.reduce((sum, b) => sum + b.net_payable_amount, 0);
        const categoryDistributionData = Object.entries(expenseBreakdown || {}).map(([name, value]) => ({name, value})).filter(item => Number(item.value) > 0);
        const pnlData = getPNLDataForProject(project.id, startDate, endDate) || { totalIncome: 0, totalExpenses: 0, netResult: 0 };
        const { totalIncome, totalExpenses: periodTotalExpenses, netResult } = pnlData;
        const billStatusData = Object.values(BillStatus).map(status => ({ name: status, count: periodBills.filter(b => b.payment_status === status).length }));

        return { totalBilled, remainingBudget: remainingBalance, projectProgress: expensePercentage, categoryDistributionData, billStatusData, lifetimeTotalExpenses, contract_estimate, periodPnl: { totalIncome, totalExpenses: periodTotalExpenses, netResult } };
    }, [state, project.id, startDate, endDate, getProjectFinancialSummary, getPNLDataForProject]);

    const controlClasses = "w-full text-sm font-bold bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-2xl px-4 py-3 h-[52px]";
    
    return (
        <div className="space-y-8 pb-20 w-full mx-auto px-4 sm:px-6 lg:px-8">
            {/* Row 1: Project Info & Budget */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Project Info Card */}
                <div className="xl:col-span-1 bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-800 rounded-3xl p-8 shadow-sm flex flex-col justify-between">
                    <div>
                        <h3 className="text-base font-black text-gov-black dark:text-white uppercase tracking-widest mb-8">Project Details</h3>
                        <div className="space-y-6">
                            <div>
                                <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Status</p>
                                <span className={`inline-block px-4 py-1.5 text-sm font-bold rounded-lg mt-2 ${
                                    project.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                                    project.status === 'Completed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                    project.status === 'On Hold' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                                    'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                                }`}>
                                    {project.status}
                                </span>
                            </div>
                            <div>
                                <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Contract No.</p>
                                <p className="text-base font-bold text-gov-black dark:text-white mt-1">{project.contract_number}</p>
                            </div>
                            <div>
                                <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Location</p>
                                <p className="text-base font-bold text-gov-black dark:text-white mt-1">{project.location}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Start Date</p>
                                    <p className="text-base font-bold text-gov-black dark:text-white mt-1">{formatDate(project.start_date)}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">End Date</p>
                                    <p className="text-base font-bold text-gov-black dark:text-white mt-1">{formatDate(project.end_date)}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* Budget Slider */}
                <div className="xl:col-span-2 flex flex-col justify-center">
                    <BudgetSlider totalEstimate={data.contract_estimate} totalExpenses={data.lifetimeTotalExpenses} remainingBalance={data.remainingBudget} />
                </div>
            </div>

            {/* Row 2: Period Analysis Section */}
            <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-800 rounded-3xl p-8 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                    <h3 className="text-base font-black text-gov-black dark:text-white uppercase tracking-widest">Period Analysis</h3>
                    <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-900/50 p-2 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="text-sm font-bold bg-transparent border-none outline-none text-gov-black dark:text-white cursor-pointer px-2" />
                        <span className="text-gray-400 font-bold text-sm">-</span>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="text-sm font-bold bg-transparent border-none outline-none text-gov-black dark:text-white cursor-pointer px-2" />
                    </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <KPICard title="Income (Billed)" value={data.periodPnl.totalIncome} colorClass="text-green-600 dark:text-green-400" bgClass="bg-green-50/50 dark:bg-green-900/10" />
                    <KPICard title="Expenses" value={data.periodPnl.totalExpenses} colorClass="text-red-600 dark:text-red-400" bgClass="bg-red-50/50 dark:bg-red-900/10" />
                    <KPICard title="Net Result" value={data.periodPnl.netResult} colorClass={data.periodPnl.netResult >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'} bgClass={data.periodPnl.netResult >= 0 ? 'bg-green-50/50 dark:bg-green-900/10' : 'bg-red-50/50 dark:bg-red-900/10'} />
                </div>
            </div>
            
            {/* Row 3: Breakdown & Bill Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Expense Breakdown */}
                <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-800 rounded-3xl p-8 shadow-sm">
                    <h3 className="text-base font-black text-gov-black dark:text-white uppercase tracking-widest mb-8">Lifetime Expense Breakdown</h3>
                    <div className="space-y-6">
                        {data.categoryDistributionData.sort((a, b) => b.value - a.value).map((item, idx) => (
                            <div key={idx}>
                                <div className="flex justify-between items-end mb-3">
                                    <span className="text-sm font-bold text-gray-600 dark:text-gray-300">{item.name}</span>
                                    <span className="text-base font-black font-mono text-gov-black dark:text-white">{formatCurrency(item.value)}</span>
                                </div>
                                <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.min((item.value / (data.lifetimeTotalExpenses || 1)) * 100, 100)}%` }}
                                        transition={{ duration: 1, ease: "easeOut" }}
                                        className="bg-gov-orange h-full rounded-full" 
                                    />
                                </div>
                            </div>
                        ))}
                        {data.categoryDistributionData.length === 0 && (
                            <p className="text-sm text-gray-500 italic py-6 text-center">No expenses recorded yet.</p>
                        )}
                    </div>
                </div>

                {/* Bill Status */}
                <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-800 rounded-3xl p-8 shadow-sm">
                    <h3 className="text-base font-black text-gov-black dark:text-white uppercase tracking-widest mb-8">Period Bill Status</h3>
                    <div className="space-y-4">
                        {data.billStatusData.map((status, idx) => (
                            <div key={idx} className="flex items-center justify-between p-5 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border border-gray-100 dark:border-gray-800">
                                <span className="text-sm font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide">{status.name}</span>
                                <span className="text-2xl font-black font-mono text-gov-black dark:text-white">{status.count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Row 4: Quick Actions */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <button onClick={() => setActiveTab('Ledger')} className="flex flex-col items-start justify-between p-6 rounded-3xl bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/30 transition-all hover:scale-[1.02] active:scale-95 h-40">
                    <div className="w-12 h-12 rounded-full bg-orange-200 dark:bg-orange-800/50 flex items-center justify-center text-orange-700 dark:text-orange-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                    </div>
                    <div className="text-left mt-auto">
                        <p className="text-xs font-black text-orange-600 uppercase tracking-widest mb-1">Manage</p>
                        <p className="text-base font-black text-orange-700 dark:text-orange-300">Daily Ledger</p>
                    </div>
                </button>
                
                <button onClick={() => setActiveTab('Bills')} className="flex flex-col items-start justify-between p-6 rounded-3xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 transition-all hover:scale-[1.02] active:scale-95 h-40">
                    <div className="w-12 h-12 rounded-full bg-emerald-200 dark:bg-emerald-800/50 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    </div>
                    <div className="text-left mt-auto">
                        <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Manage</p>
                        <p className="text-base font-black text-emerald-700 dark:text-emerald-300">All Bills</p>
                    </div>
                </button>

                <button onClick={() => setActiveTab('Reports')} className="flex flex-col items-start justify-between p-6 rounded-3xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 transition-all hover:scale-[1.02] active:scale-95 h-40">
                    <div className="w-12 h-12 rounded-full bg-blue-200 dark:bg-blue-800/50 flex items-center justify-center text-blue-700 dark:text-blue-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                    </div>
                    <div className="text-left mt-auto">
                        <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1">View</p>
                        <p className="text-base font-black text-blue-700 dark:text-blue-300">Reports</p>
                    </div>
                </button>

                <button onClick={() => setActiveTab('Settings')} className="flex flex-col items-start justify-between p-6 rounded-3xl bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900/30 transition-all hover:scale-[1.02] active:scale-95 h-40">
                    <div className="w-12 h-12 rounded-full bg-purple-200 dark:bg-purple-800/50 flex items-center justify-center text-purple-700 dark:text-purple-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    </div>
                    <div className="text-left mt-auto">
                        <p className="text-xs font-black text-purple-600 uppercase tracking-widest mb-1">Manage</p>
                        <p className="text-base font-black text-purple-700 dark:text-purple-300">Settings</p>
                    </div>
                </button>
            </div>
        </div>
    );
};