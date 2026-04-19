import React, { useMemo, useState } from 'react';
import { 
    ResponsiveContainer, 
    BarChart, 
    Bar, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    Legend, 
    AreaChart, 
    Area 
} from 'recharts';
import { AppStateHook, FinishedGoods, Sale, ProductionRun, Expense } from '../types';
import { Card } from './Card';
import { 
    formatCurrency, 
    formatNumber, 
    getTodayDateString, 
    getDateStringDaysAgo 
} from '../utils/formatters';
import { CustomerDetailView } from './CustomerDetailView';
import { useCountUp } from '../hooks/useCountUp';
import { useTheme } from '../hooks/useTheme';
import { ProductionDayModal } from './ProductionDayModal';
import { SalesDayModal } from './SalesDayModal';
import { ExpenseModal } from './ExpenseModal';
import { Modal } from './Modal';
import { processTransactions } from '../utils/calculations';

const SnapshotCard: React.FC<{
    title: string;
    icon: React.ReactNode;
    value: number;
    isCurrency?: boolean;
    accentColor: string;
    subtext?: string;
    onClick: () => void;
}> = ({ title, icon, value, isCurrency = true, accentColor, subtext, onClick }) => {
    const animatedValue = useCountUp(value);

    return (
        <button 
            onClick={onClick}
            className="p-5 md:p-6 rounded-3xl bg-white dark:bg-dark-card border border-border dark:border-dark-border shadow-sm flex flex-col justify-between text-left transition-all hover:scale-[1.02] hover:shadow-[0px_15px_30px_rgba(0,0,0,0.08)] dark:hover:shadow-lg active:scale-[0.98] group relative overflow-hidden h-full w-full"
        >
            <div className={`absolute top-0 right-0 w-32 h-32 -mr-10 -mt-10 opacity-[0.03] rounded-full transition-transform group-hover:scale-150 ${accentColor}`} />
            
            <div className="flex justify-between items-start mb-4 md:mb-6 relative z-10">
                <div className={`p-3 rounded-2xl bg-opacity-10 ${accentColor}`}>
                    <span className={`text-xl ${accentColor.replace('bg-', 'text-')}`}>
                        {icon}
                    </span>
                </div>
                {subtext && (
                    <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted bg-gray-50 dark:bg-dark-border px-2.5 py-1 rounded-lg border border-border dark:border-dark-border shadow-sm">
                        {subtext}
                    </span>
                )}
            </div>
            <div className="relative z-10">
                <h3 className="text-[10px] md:text-xs font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5">{title}</h3>
                <div className="text-2xl md:text-3xl lg:text-4xl font-bold font-mono text-text-primary dark:text-dark-text-primary tracking-tighter">
                    {isCurrency ? formatCurrency(animatedValue) : formatNumber(animatedValue, 0)}
                </div>
                <div className="flex items-center gap-1.5 mt-3 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Expand Details</p>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </div>
            </div>
        </button>
    );
};

export const ManagerOverview: React.FC<{ appState: AppStateHook, finishedGoods: FinishedGoods }> = ({ appState, finishedGoods }) => {
    const { state } = appState;
    const [theme] = useTheme();
    const [viewingCustomer, setViewingCustomer] = useState<string | null>(null);

    // Modal states
    const [isProductionModalOpen, setIsProductionModalOpen] = useState(false);
    const [isSalesModalOpen, setIsSalesModalOpen] = useState(false);
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
    const [isPendingModalOpen, setIsPendingModalOpen] = useState(false);

    const { materialLedgers } = useMemo(() => {
        return { materialLedgers: {} }; 
    }, []);

    const todaySummary = useMemo(() => {
        if (!state) return { bricksProduced: 0, salesToday: 0, expensesToday: 0, totalPending: 0 };
        const today = getTodayDateString();
        const runs = state.productionRuns || [];
        const sales = state.sales || [];
        const expenses = state.expenses || [];

        const bricksProduced = runs
            .filter(r => r.date === today)
            .reduce((sum, r) => sum + (r.bricksProduced || 0), 0);
        const salesToday = sales
            .filter(s => s.date === today)
            .reduce((sum, s) => sum + (s.amount || 0), 0);
        const expensesToday = expenses
            .filter(e => e.date === today)
            .reduce((sum, e) => sum + (e.amount || 0), 0);
        
        const customerNames = Array.from(new Set(sales.map(s => (s.particulars || '').trim())));
        const totalPending = customerNames.reduce<number>((total, name) => {
            if (!name) return total;
            const cSales = sales.filter(s => (s.particulars || '').trim() === name);
            const opening = cSales[0]?.previousBalance || 0;
            const billed = cSales.reduce((sum, s) => sum + (s.amount || 0), 0);
            const paid = cSales.flatMap(s => s.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
            const balance = opening + billed - paid;
            return total + (balance > 0 ? balance : 0);
        }, 0);

        return { bricksProduced, salesToday, expensesToday, totalPending };
    }, [state.productionRuns, state.sales, state.expenses]);

    const pendingCollectionsList = useMemo(() => {
        if (!state) return [];
        const sales = state.sales || [];
        const customerNames = Array.from(new Set(sales.map(s => (s.particulars || '').trim())));
        return customerNames.map(name => {
            if (!name) return null;
            const cSales = sales.filter(s => (s.particulars || '').trim() === name);
            const sorted = [...cSales].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            const opening = sorted[0]?.previousBalance || 0;
            const billed = cSales.reduce((sum, s) => sum + (s.amount || 0), 0);
            const paid = cSales.flatMap(s => s.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
            return {
                name,
                billed,
                paid,
                balance: opening + billed - paid
            };
        }).filter((c): c is NonNullable<typeof c> => !!c && c.balance > 0.01).sort((a,b) => b.balance - a.balance);
    }, [state.sales]);

    const weeklyTrendData = useMemo(() => {
        if (!state) return [];
        const data = [];
        const sales = state.sales || [];
        const expenses = state.expenses || [];
        const runs = state.productionRuns || [];

        for (let i = 6; i >= 0; i--) {
            const dateStr = getDateStringDaysAgo(i);
            const sTotal = sales.filter(s => s.date === dateStr).reduce((sum, s) => sum + (s.amount || 0), 0);
            const eTotal = expenses.filter(e => e.date === dateStr).reduce((sum, e) => sum + (e.amount || 0), 0);
            const pTotal = runs.filter(r => r.date === dateStr).reduce((sum, r) => sum + (r.bricksProduced || 0), 0);
            data.push({
                name: new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' }),
                Sales: sTotal,
                Expenses: eTotal,
                Bricks: pTotal
            });
        }
        return data;
    }, [state.sales, state.expenses, state.productionRuns]);

    const chartGridColor = theme === 'dark' ? '#333' : '#F1F5F9';
    const chartTextColor = theme === 'dark' ? '#666' : '#64748B';

    if (!appState || !state) return null;

    return (
        <div className="space-y-6 md:space-y-8 pb-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <SnapshotCard 
                    title="Production Today" 
                    icon="🏗️" 
                    value={todaySummary.bricksProduced} 
                    isCurrency={false} 
                    accentColor="bg-primary" 
                    onClick={() => setIsProductionModalOpen(true)}
                />
                <SnapshotCard 
                    title="Sales Today" 
                    icon="💰" 
                    value={todaySummary.salesToday} 
                    accentColor="bg-positive" 
                    onClick={() => setIsSalesModalOpen(true)}
                />
                <SnapshotCard 
                    title="Expenses Today" 
                    icon="🧾" 
                    value={todaySummary.expensesToday} 
                    accentColor="bg-negative" 
                    onClick={() => setIsExpenseModalOpen(true)}
                />
                <SnapshotCard 
                    title="Pending Collections" 
                    icon="⏳" 
                    value={todaySummary.totalPending} 
                    accentColor="bg-warning" 
                    onClick={() => setIsPendingModalOpen(true)}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Performance Trend">
                    {weeklyTrendData.length > 0 ? (
                        <div className="h-[250px] md:h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={weeklyTrendData} margin={{ left: -20, right: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: chartTextColor, fontWeight: 600 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: chartTextColor, fontWeight: 600 }} />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#111827', color: '#FFFFFF', fontSize: '11px', fontWeight: 'bold', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                    />
                                    <Bar dataKey="Sales" fill="#F97316" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : <div className="h-[250px] flex items-center justify-center italic opacity-40">No trend data available</div>}
                </Card>
                <Card title="Production Volume">
                    {weeklyTrendData.length > 0 ? (
                        <div className="h-[250px] md:h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={weeklyTrendData} margin={{ left: -20, right: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: chartTextColor, fontWeight: 600 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: chartTextColor, fontWeight: 600 }} />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#111827', color: '#FFFFFF', fontSize: '11px', fontWeight: 'bold', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                    />
                                    <Area type="monotone" dataKey="Bricks" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.1} strokeWidth={3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : <div className="h-[250px] flex items-center justify-center italic opacity-40">No production data available</div>}
                </Card>
            </div>

            {/* Daily Drill-down Modals */}
            {isProductionModalOpen && (
                <ProductionDayModal 
                    isOpen={isProductionModalOpen}
                    onClose={() => setIsProductionModalOpen(false)}
                    date={getTodayDateString()}
                    appState={appState}
                    materialLedgers={materialLedgers as any}
                />
            )}

            {isSalesModalOpen && (
                <SalesDayModal 
                    isOpen={isSalesModalOpen}
                    onClose={() => setIsSalesModalOpen(false)}
                    date={getTodayDateString()}
                    appState={appState}
                    finishedGoodsStock={finishedGoods.balance}
                />
            )}

            {isExpenseModalOpen && (
                <ExpenseModal 
                    isOpen={isExpenseModalOpen}
                    onClose={() => setIsExpenseModalOpen(false)}
                    appState={appState}
                    date={getTodayDateString()}
                    showDateField={true}
                    keepOpenOnAdd={true}
                />
            )}

            {isPendingModalOpen && (
                <Modal
                    isOpen={isPendingModalOpen}
                    onClose={() => setIsPendingModalOpen(false)}
                    title="Pending Collections"
                    size="4xl"
                    footer={<button onClick={() => setIsPendingModalOpen(false)} className="w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold uppercase tracking-widest py-3 px-12 rounded-xl hover:bg-primary-hover shadow-lg transition-all active:scale-95 text-xs">Close</button>}
                >
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-5 bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-2xl shadow-sm">
                                <p className="text-[10px] font-bold uppercase text-text-muted dark:text-dark-text-secondary tracking-widest mb-1">Total Outstanding</p>
                                <p className="text-2xl md:text-3xl font-bold font-mono text-negative tracking-tight">{formatCurrency(todaySummary.totalPending)}</p>
                            </div>
                            <div className="p-5 bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-2xl shadow-sm">
                                <p className="text-[10px] font-bold uppercase text-text-muted dark:text-dark-text-secondary tracking-widest mb-1">Active Accounts</p>
                                <p className="text-2xl md:text-3xl font-bold font-mono text-text-primary dark:text-dark-text-primary tracking-tight">{pendingCollectionsList.length}</p>
                            </div>
                        </div>

                        <div className="overflow-hidden border border-border dark:border-dark-border rounded-2xl shadow-sm bg-white dark:bg-dark-content-area">
                            <table className="w-full text-xs md:text-sm text-left">
                                <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                                    <tr>
                                        <th className="px-6 py-4">Customer</th>
                                        <th className="px-6 py-4 text-right">Balance Due</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border dark:divide-dark-border">
                                    {pendingCollectionsList.length > 0 ? pendingCollectionsList.map((c, i) => (
                                        <tr 
                                            key={i} 
                                            className="hover:bg-gray-50 dark:hover:bg-dark-primary/5 cursor-pointer transition-colors group"
                                            onClick={() => {
                                                setViewingCustomer(c.name);
                                                setIsPendingModalOpen(false);
                                            }}
                                        >
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-text-primary dark:text-dark-text-primary text-base mb-0.5">{c.name}</div>
                                                <div className="text-[10px] text-text-muted dark:text-dark-text-secondary font-bold uppercase tracking-widest">Billed: {formatCurrency(c.billed)}</div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="font-mono font-bold text-negative text-lg">{formatCurrency(c.balance)}</div>
                                                <div className="text-[10px] text-primary font-bold uppercase tracking-widest mt-1 opacity-0 group-hover:opacity-100 transition-opacity">View Ledger →</div>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={2} className="px-6 py-20 text-center">
                                                <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest italic">No outstanding collections found</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </Modal>
            )}

            {viewingCustomer && <CustomerDetailView customerName={viewingCustomer} appState={appState} onClose={() => setViewingCustomer(null)} finishedGoodsStock={finishedGoods.balance} />}
        </div>
    );
};