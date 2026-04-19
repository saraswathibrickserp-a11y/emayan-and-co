import React, { useMemo, useState } from 'react';
import { 
    ResponsiveContainer, 
    AreaChart, Area, 
    LineChart, Line,
    BarChart, Bar,
    PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend 
} from 'recharts';
import { motion } from 'framer-motion';
import { AppStateHook, FinishedGoods, DateRange } from '../types';
import { Card } from './Card';
import { 
    formatCurrency, 
    formatCompactCurrency,
    formatNumber, 
    getTodayDateString, 
    getDateStringDaysAgo,
    formatDate
} from '../utils/formatters';
import { processTransactions } from '../utils/calculations';
import { useTheme } from '../hooks/useTheme';

type TimePreset = 'month' | '3months' | '6months' | 'lifetime';

interface DashboardOverviewProps {
    appState: AppStateHook;
    finishedGoods: FinishedGoods;
}

// Simple Icons
const Icons = {
    Revenue: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>,
    Expenses: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="8" y="2" rx="1"/></svg>,
    Profit: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m19 20-4-4h3V5c0-1.1-.9-2-2-2h-5c-1.1 0-2 .9-2 2v5H5l4 4H6l4 4H9l4 4Z"/></svg>,
    Efficiency: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2h10"/><path d="M5 6h14"/><rect width="18" height="12" x="3" y="10" rx="2"/></svg>
};

const MetricCard: React.FC<{
    title: string;
    value: number;
    subtext: string;
    icon: React.ReactNode;
    isCurrency?: boolean;
    colorClass?: string;
    bgClass?: string;
    description?: string;
}> = ({ title, value, subtext, icon, isCurrency = true, colorClass = "text-text-primary", bgClass="bg-white dark:bg-dark-card", description }) => (
    <div className={`${bgClass} border border-border dark:border-dark-border rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm flex flex-col justify-between group transition-all hover:shadow-[0px_10px_25px_rgba(0,0,0,0.06)] dark:hover:shadow-xl relative overflow-hidden`}>
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            {icon}
        </div>
        <div>
            <div className="flex items-center gap-2 mb-2 md:mb-3">
                <span className={`p-1 md:p-1.5 rounded-lg bg-gray-50 dark:bg-black/20 ${colorClass.replace('text-', 'text-opacity-70 text-')}`}>{icon}</span>
                <h3 className="text-[10px] font-bold text-text-muted dark:text-gray-500 uppercase tracking-[0.2em]">{title}</h3>
            </div>
            <p className={`text-2xl md:text-3xl font-bold font-mono tracking-tight ${colorClass}`}>
                {isCurrency ? formatCompactCurrency(value) : formatNumber(value, 0)}
            </p>
            {description && <p className="text-[10px] text-text-muted mt-1 font-medium leading-tight opacity-70">{description}</p>}
        </div>
        <div className="mt-3 md:mt-4 pt-2 md:pt-3 border-t border-border/50 dark:border-dark-border/50">
            <span className="text-[10px] font-bold text-text-muted dark:text-dark-text-inactive/50 uppercase tracking-widest">{subtext}</span>
        </div>
    </div>
);

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ appState, finishedGoods }) => {
    const { state } = appState;
    const [theme] = useTheme();
    const [rangePreset, setRangePreset] = useState<TimePreset>('month');

    const range = useMemo((): DateRange => {
        if (!state) return { start: getDateStringDaysAgo(30), end: getTodayDateString() };
        const end = getTodayDateString();
        const sales = state.sales || [];
        switch (rangePreset) {
            case 'month': return { start: getDateStringDaysAgo(30), end };
            case '3months': return { start: getDateStringDaysAgo(90), end };
            case '6months': return { start: getDateStringDaysAgo(180), end };
            case 'lifetime': 
                const dates = [...sales].map(s => s.date).sort();
                return { start: dates[0] || getDateStringDaysAgo(365), end };
            default: return { start: getDateStringDaysAgo(30), end };
        }
    }, [rangePreset, state.sales]);

    const processed = useMemo(() => {
        if (!state) return {
            summary: { totalRevenue: 0, totalExpenses: 0, netProfit: 0, profitMargin: 0, avgCostPerBrick: 0, totalBricks: 0 },
            trends: [], expenseMix: [], topCustomers: [], collectionRatio: 100, inventoryValue: 0
        };
        const { salesWithCogs } = processTransactions(state);
        
        const inRangeSales = (salesWithCogs || []).filter(s => s.date >= range.start && s.date <= range.end);
        const inRangeExpenses = (state.expenses || []).filter(e => e.date >= range.start && e.date <= range.end);
        const inRangeProduction = (state.productionRuns || []).filter(p => p.date >= range.start && p.date <= range.end);
        const inRangeSalaries = (state.salaryRecords || []).filter(s => s.date >= range.start && s.date <= range.end);

        const totalRevenue = inRangeSales.reduce((sum, s) => sum + (s.amount || 0), 0);
        const totalMaterialCost = inRangeSales.reduce((sum, s) => sum + (s.materialCogs || 0), 0);
        const totalOperatingExp = inRangeExpenses.reduce((sum, e) => sum + (e.amount || 0), 0) + inRangeSalaries.reduce((sum, s) => sum + (s.salary || 0), 0);
        const totalExpenses = totalMaterialCost + totalOperatingExp;
        const netProfit = totalRevenue - totalExpenses;
        const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

        const totalBricksProducedInRange = inRangeProduction.reduce((sum, p) => sum + (p.bricksProduced || 0), 0);
        const avgCostPerBrickInRange = totalBricksProducedInRange > 0 ? totalExpenses / totalBricksProducedInRange : finishedGoods.avgCostPerBrick;

        const trendMap = new Map<string, { name: string; Sales: number; Expenses: number; Profit: number; CostPerBrick: number; Bricks: number }>();
        
        const startDate = new Date(range.start);
        const endDate = new Date(range.end);
        
        if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
            let iterations = 0;
            for (let d = new Date(startDate); d <= endDate && iterations < 24; d.setMonth(d.getMonth() + 1)) {
                const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
                trendMap.set(key, { name: key, Sales: 0, Expenses: 0, Profit: 0, CostPerBrick: 0, Bricks: 0 });
                iterations++;
            }
        }

        inRangeSales.forEach(s => {
            const dateObj = new Date(s.date);
            if (isNaN(dateObj.getTime())) return;
            const key = dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
            if (trendMap.has(key)) {
                const entry = trendMap.get(key)!;
                entry.Sales += (s.amount || 0);
                entry.Expenses += (s.materialCogs || 0);
            }
        });
        inRangeExpenses.forEach(e => {
            const dateObj = new Date(e.date);
            if (isNaN(dateObj.getTime())) return;
            const key = dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
            if (trendMap.has(key)) trendMap.get(key)!.Expenses += (e.amount || 0);
        });
        inRangeProduction.forEach(p => {
            const dateObj = new Date(p.date);
            if (isNaN(dateObj.getTime())) return;
            const key = dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
            if (trendMap.has(key)) trendMap.get(key)!.Bricks += (p.bricksProduced || 0);
        });

        const trendData = Array.from(trendMap.values()).map(entry => ({
            ...entry,
            Profit: entry.Sales - entry.Expenses,
            CostPerBrick: entry.Bricks > 0 ? entry.Expenses / entry.Bricks : 0
        }));

        const mixMap: Record<string, number> = {};
        inRangeExpenses.forEach(e => mixMap[e.category] = (mixMap[e.category] || 0) + (e.amount || 0));
        mixMap['Salary'] = inRangeSalaries.reduce((sum, s) => sum + (s.salary || 0), 0);
        mixMap['Materials'] = totalMaterialCost;
        
        const mixData = Object.entries(mixMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);

        const totalBilled = inRangeSales.reduce((sum, s) => sum + (s.amount || 0), 0);
        const totalPaid = inRangeSales.flatMap(s => s.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
        const collectionRatio = totalBilled > 0 ? (totalPaid / totalBilled) * 100 : 100;

        const custMap: Record<string, number> = {};
        inRangeSales.forEach(s => custMap[s.particulars] = (custMap[s.particulars] || 0) + (s.amount || 0));
        const topCustomers = Object.entries(custMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 5);

        return {
            summary: { totalRevenue, totalExpenses, netProfit, profitMargin, avgCostPerBrick: avgCostPerBrickInRange, totalBricks: totalBricksProducedInRange },
            trends: trendData,
            expenseMix: mixData,
            topCustomers,
            collectionRatio,
            inventoryValue: finishedGoods.stockValue
        };
    }, [state, range, finishedGoods.avgCostPerBrick, finishedGoods.stockValue]);

    const chartConfig = theme === 'dark' ? {
        grid: '#222',
        text: '#666',
        revenue: '#FF7A00',
        expense: '#F87171',
        profit: '#4ADE80',
        cost: '#60A5FA'
    } : {
        grid: '#F1F5F9',
        text: '#64748B',
        revenue: '#F97316',
        expense: '#EF4444',
        profit: '#10B981',
        cost: '#3B82F6'
    };

    const PALETTE = ['#F97316', '#3B82F6', '#16A34A', '#F59E0B', '#EF4444', '#A855F7'];

    if (!appState || !state) return null;

    return (
        <div className="space-y-6 md:space-y-10 animate-fade-in pb-20 max-w-[1440px] mx-auto px-4">
            {/* Header / Filter Bar */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 py-4 md:py-6 border-b border-border dark:border-dark-border">
                <div>
                    <h2 className="text-lg md:text-xl font-bold text-text-primary dark:text-dark-text-primary tracking-tight">Business Summary</h2>
                    <p className="text-[10px] md:text-[11px] text-text-muted font-bold uppercase tracking-widest mt-0.5">Date Range: {formatDate(range.start)} — {formatDate(range.end)}</p>
                </div>
                <div className="p-1 bg-gray-100 dark:bg-black/40 border border-border dark:border-dark-border rounded-xl flex gap-0.5 shadow-inner w-full sm:w-auto overflow-x-auto no-scrollbar">
                    {[
                        { id: 'month', label: '30 Days' },
                        { id: '3months', label: '3 Months' },
                        { id: '6months', label: '6 Months' },
                        { id: 'lifetime', label: 'Total' }
                    ].map(p => (
                        <button
                            key={p.id}
                            onClick={() => setRangePreset(p.id as TimePreset)}
                            className={`flex-1 sm:flex-none px-3 md:px-4 py-1.5 text-[8px] md:text-[9px] font-black uppercase tracking-widest rounded-lg transition-all whitespace-nowrap ${
                                rangePreset === p.id 
                                ? 'bg-white dark:bg-dark-card text-primary shadow-sm' 
                                : 'text-text-secondary hover:text-text-primary dark:hover:text-white'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <MetricCard 
                    title="Total Sales" 
                    value={processed.summary.totalRevenue} 
                    subtext="Total Money Earned" 
                    icon={<Icons.Revenue />}
                    colorClass="text-primary"
                />
                <MetricCard 
                    title="Total Expenses" 
                    value={processed.summary.totalExpenses} 
                    subtext="Total Money Spent" 
                    icon={<Icons.Expenses />}
                    colorClass="text-negative"
                />
                <MetricCard 
                    title="Net Profit" 
                    value={processed.summary.netProfit} 
                    subtext={`${processed.summary.profitMargin.toFixed(1)}% Profit Margin`} 
                    icon={<Icons.Profit />}
                    colorClass={processed.summary.netProfit >= 0 ? "text-positive" : "text-negative"}
                    bgClass={processed.summary.netProfit >= 0 ? "bg-emerald-50/20 dark:bg-emerald-950/5" : "bg-red-50/20 dark:bg-red-950/5"}
                />
                <MetricCard 
                    title="Cost Per Brick" 
                    value={processed.summary.avgCostPerBrick} 
                    subtext="Average Cost to Make" 
                    icon={<Icons.Efficiency />}
                    colorClass="text-blue-500"
                    description="Total cost per unit"
                />
            </div>

            {/* Trends Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                <Card title="Sales vs Expenses" className="border-none shadow-lg">
                    {processed.trends.length > 0 ? (
                        <div className="h-[240px] md:h-[320px] w-full pt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={processed.trends} margin={{ left: -20, right: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartConfig.grid} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: chartConfig.text }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: chartConfig.text }} />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#111827', color: '#FFFFFF', fontSize: '11px', fontWeight: 'bold', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                        formatter={(v: number) => formatCompactCurrency(v)}
                                    />
                                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: '700', paddingBottom: '20px' }} />
                                    <Line type="monotone" name="Sales" dataKey="Sales" stroke={chartConfig.revenue} strokeWidth={3} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6, strokeWidth: 0 }} />
                                    <Line type="monotone" name="Expenses" dataKey="Expenses" stroke={chartConfig.expense} strokeWidth={3} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6, strokeWidth: 0 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-[240px] md:h-[320px] flex items-center justify-center text-text-secondary opacity-40 text-sm italic font-bold">No historical data available for this range</div>
                    )}
                </Card>

                <Card title="Profit Trend" className="border-none shadow-lg">
                    {processed.trends.length > 0 ? (
                        <div className="h-[240px] md:h-[320px] w-full pt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={processed.trends} margin={{ left: -20, right: 10 }}>
                                    <defs>
                                        <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={chartConfig.profit} stopOpacity={0.2}/>
                                            <stop offset="95%" stopColor={chartConfig.profit} stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartConfig.grid} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: chartConfig.text }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: chartConfig.text }} />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#111827', color: '#FFFFFF', fontSize: '11px', fontWeight: 'bold', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                        formatter={(v: number) => formatCompactCurrency(v)}
                                    />
                                    <Area type="monotone" name="Net Profit" dataKey="Profit" stroke={chartConfig.profit} fill="url(#colorProfit)" strokeWidth={3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-[240px] md:h-[320px] flex items-center justify-center text-text-secondary opacity-40 text-sm italic font-bold">No performance data found</div>
                    )}
                </Card>
            </div>

            {/* Breakdown & Analysis Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                <Card title="Expense Mix" className="border-none shadow-md">
                    {processed.expenseMix.length > 0 ? (
                        <div className="h-[240px] md:h-[280px] w-full pt-2">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie 
                                        data={processed.expenseMix} 
                                        dataKey="value" 
                                        nameKey="name" 
                                        cx="50%" cy="50%" 
                                        innerRadius={45} 
                                        outerRadius={70} 
                                        paddingAngle={4}
                                        stroke="none"
                                    >
                                        {processed.expenseMix.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(v: number) => formatCompactCurrency(v)} />
                                    <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', fontWeight: '700', paddingTop: '20px' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-[240px] md:h-[280px] flex items-center justify-center text-text-secondary opacity-40 text-sm italic">No expense breakdown recorded</div>
                    )}
                </Card>

                <Card title="Top Customers" className="border-none shadow-md">
                    <div className="space-y-4 md:space-y-6 pt-4">
                        {processed.topCustomers.length > 0 ? processed.topCustomers.map((cust, i) => (
                            <div key={i} className="flex flex-col gap-1.5 md:gap-2">
                                <div className="flex justify-between items-end">
                                    <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-text-primary dark:text-white truncate max-w-[140px] md:max-w-[160px]">{cust.name}</span>
                                    <span className="font-mono text-[10px] md:text-[11px] font-black text-primary">{formatCompactCurrency(cust.value)}</span>
                                </div>
                                <div className="w-full h-1.5 md:h-2 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(cust.value / (processed.topCustomers[0]?.value || 1)) * 100}%` }}
                                        className="h-full bg-primary rounded-full"
                                        transition={{ duration: 1, ease: "easeOut", delay: i * 0.05 }}
                                    />
                                </div>
                            </div>
                        )) : (
                            <div className="h-40 flex items-center justify-center italic text-text-secondary opacity-40 text-xs">No customer revenue data</div>
                        )}
                    </div>
                </Card>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 md:gap-6">
                    <div className="p-4 md:p-5 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border shadow-sm flex flex-col justify-between h-[120px] md:h-[135px]">
                        <h4 className="text-[8px] md:text-[9px] font-black text-text-secondary uppercase tracking-[0.2em] opacity-60">Stock Value</h4>
                        <p className="text-xl md:text-2xl font-black font-mono text-text-primary dark:text-white tracking-tight">{formatCompactCurrency(processed.inventoryValue)}</p>
                        <div className="text-[8px] text-text-secondary font-black uppercase tracking-widest opacity-40">Value of Bricks in Hand</div>
                    </div>
                    <div className="p-4 md:p-5 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border shadow-sm flex flex-col justify-between h-[120px] md:h-[135px]">
                        <div className="flex items-end justify-between">
                            <h4 className="text-[8px] md:text-[9px] font-black text-text-secondary uppercase tracking-[0.2em] opacity-60">Collection</h4>
                            <p className="text-lg md:text-xl font-black font-mono text-positive tracking-tight">{processed.collectionRatio.toFixed(1)}%</p>
                        </div>
                        <div className="w-full h-1 md:h-1.5 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${processed.collectionRatio}%` }}
                                className="h-full bg-positive rounded-full"
                                transition={{ duration: 1.2, ease: "circOut" }}
                            />
                        </div>
                        <div className="flex justify-between text-[7px] md:text-[8px] text-text-secondary font-black uppercase tracking-widest opacity-40">
                            <span>Pending</span>
                            <span>Received</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};