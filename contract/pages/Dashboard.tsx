import React, { useMemo, useState } from 'react';
import { GovAppStateHook, Project, ProjectStatus, BillStatus, LedgerExpense, MaterialPurchase, PlantLog, VehicleLog, OtherExpense } from '../types';
import { Card } from '../../components/Card';
import { formatCurrency, formatDate, formatNumber, toYYYYMMDD } from '../../utils/formatters';
import { motion } from 'framer-motion';
import { useCountUp } from '../../hooks/useCountUp';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, Cell } from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { IncomeExpenseChart } from '../components/reports/IncomeExpenseChart';
import { ExpenseBreakdownPie } from '../components/reports/ExpenseBreakdownPie';

interface DashboardProps {
    appState: GovAppStateHook;
    onViewProject: (projectId: string) => void;
}

// Icons for KPI cards
const KpiProjectsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M4 21V10l8-6 8 6v11"/></svg>;
const KpiIncomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>;
const KpiExpenseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>;
const KpiProfitIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
const KpiBillsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><polyline points="14 2 14 8 20 8"/></svg>;
const KpiPendingIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;

const KPICard: React.FC<{ title: string; value: number; icon: React.ReactNode; isCurrency?: boolean; suffix?: string; colorClass?: string; }> = ({ title, value, icon, isCurrency = true, suffix = '', colorClass = 'text-gov-black dark:text-white' }) => {
    const animatedValue = useCountUp(value, 1500);
    const displayValue = isCurrency ? formatCurrency(animatedValue) : formatNumber(animatedValue, suffix ? 2 : 0);
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-800 shadow-md flex items-start gap-4 overflow-hidden">
            <div className={`p-3 rounded-lg bg-gov-orange/10 text-gov-orange flex-shrink-0`}>{icon}</div>
            <div className="overflow-hidden">
                <h3 className="text-sm font-medium text-gov-grey dark:text-gray-400 truncate">{title}</h3>
                <p className={`text-xl lg:text-2xl font-bold font-mono mt-1 truncate ${colorClass}`}>{displayValue}{suffix}</p>
            </div>
        </motion.div>
    );
};

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="p-2 bg-white/80 dark:bg-black/80 backdrop-blur-sm rounded-lg border border-gray-300 dark:border-gray-700 shadow-lg text-sm">
                <p className="font-bold mb-1">{label}</p>
                {payload.map((p: any, i: number) => (
                    <div key={i} style={{ color: p.color || p.fill }}>{`${p.name}: ${formatCurrency(p.value)}`}</div>
                ))}
            </div>
        );
    }
    return null;
};

export const Dashboard: React.FC<DashboardProps> = ({ appState, onViewProject }) => {
    const { state } = appState;
    const [theme] = useTheme();
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setMonth(d.getMonth() - 6);
        return toYYYYMMDD(d);
    });
    const [endDate, setEndDate] = useState(toYYYYMMDD(new Date()));

    const dashboardData = useMemo(() => {
        const isInRange = (date: string) => {
            const d = date.split('T')[0];
            return d >= startDate && d <= endDate;
        };

        // --- KPI Calculations ---
        const activeProjects = state.projects.filter(p => p.status === ProjectStatus.ACTIVE).length;
        const completedProjects = state.projects.filter(p => p.status === ProjectStatus.COMPLETED).length;
        
        const billsInRange = state.bills.filter(b => isInRange(b.bill_date));
        const totalIncome = billsInRange.reduce((sum, b) => sum + b.bill_amount, 0);
        
        const materialCost = state.material_purchases.filter(p => isInRange(p.date)).reduce((sum, p) => sum + p.total_expenses, 0);
        const plantCost = state.plant_logs.filter(p => isInRange(p.date)).reduce((sum, p) => sum + p.total_cost, 0);
        const vehicleCost = state.vehicle_logs.filter(v => isInRange(v.date)).reduce((sum, p) => sum + p.total_cost, 0);
        const otherCost = state.other_expenses.filter(o => isInRange(o.date)).reduce((sum, p) => sum + p.amount, 0);
        const ledgerExpenses = state.ledger_expenses.filter(le => isInRange(le.date)).reduce((sum, le) => sum + le.amount, 0);
        const commissionCost = state.commissions.filter(c => isInRange(c.date)).reduce((sum, c) => sum + c.amount, 0);
        
        const totalExpenses = materialCost + plantCost + vehicleCost + otherCost + ledgerExpenses + commissionCost;
        const netProfit = totalIncome - totalExpenses;

        const unpaidBills = state.bills.filter(b => b.payment_status !== BillStatus.PAID);
        const pendingPayments = unpaidBills.reduce((sum, b) => {
            const paid = (b.payments || []).reduce((pSum, p) => pSum + p.amount, 0);
            return sum + (b.net_payable_amount - paid);
        }, 0);

        // --- Chart Data Calculations ---
        const monthlyData: { [key: string]: { month: string, income: number, expenses: number }} = {};
        const getMonthKey = (dateStr: string) => {
            const d = new Date(dateStr);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        };

        billsInRange.forEach(b => {
            const key = getMonthKey(b.bill_date);
            if(!monthlyData[key]) monthlyData[key] = { month: key, income: 0, expenses: 0};
            monthlyData[key].income += b.bill_amount;
        });

        const allExpenses: { date: string, amount: number }[] = [
            ...state.material_purchases.map(e => ({ date: e.date, amount: e.total_expenses })),
            ...state.plant_logs.map(e => ({ date: e.date, amount: e.total_cost })),
            ...state.vehicle_logs.map(e => ({ date: e.date, amount: e.total_cost })),
            ...state.other_expenses.map(e => ({ date: e.date, amount: e.amount })),
            ...state.ledger_expenses.map(e => ({ date: e.date, amount: e.amount })),
            ...state.commissions.map(e => ({ date: e.date, amount: e.amount }))
        ];

        allExpenses.forEach(e => {
            if(isInRange(e.date)) {
                const key = getMonthKey(e.date);
                if(!monthlyData[key]) monthlyData[key] = { month: key, income: 0, expenses: 0};
                monthlyData[key].expenses += e.amount;
            }
        });
        const incomeExpenseChartData = Object.values(monthlyData).sort((a,b) => a.month.localeCompare(b.month));

        const categoryDistributionData = [
            { name: 'Materials', value: materialCost }, { name: 'Plant', value: plantCost },
            { name: 'Vehicles', value: vehicleCost }, { name: 'Commission', value: commissionCost },
            { name: 'Other', value: otherCost + ledgerExpenses },
        ].filter(item => item.value > 0);

        const projectPerformanceData = state.projects.map(p => {
            const pnl = appState.getPNLDataForProject(p.id, startDate, endDate) || { netResult: 0 };
            return { name: p.name, 'Net Profit': pnl.netResult };
        }).sort((a,b) => b['Net Profit'] - a['Net Profit']);

        const billStatusData = Object.values(BillStatus).map(status => ({
            name: status,
            count: billsInRange.filter(b => b.payment_status === status).length,
        }));
        
        // --- Table/Feed Data ---
        const recentActivities = [
            ...state.ledgers.map(l => ({ type: 'Ledger', date: l.date, desc: `₹${l.expenses_total} expenses by ${state.supervisors.find(s=>s.id === l.supervisor_id)?.name || ''}`, project_id: l.project_id, id: l.id })),
            ...state.bills.map(b => ({ type: 'Bill', date: b.bill_date, desc: `${b.bill_type} #${b.bill_number} for ₹${b.net_payable_amount}`, project_id: b.project_id, id: b.id })),
            ...state.commissions.map(c => ({ type: 'Commission', date: c.date, desc: `₹${c.amount} to ${c.person_name}`, project_id: c.project_id, id: c.id }))
        ].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

        const projectSummaryTable = state.projects.map(p => {
             const pnl = appState.getPNLDataForProject(p.id, startDate, endDate) || { totalIncome: 0, totalExpenses: 0, netResult: 0 };
             return { ...p, totalIncome: pnl.totalIncome, totalExpenses: pnl.totalExpenses, netResult: pnl.netResult };
        });

        return {
            kpis: { totalProjects: state.projects.length, totalIncome, totalExpenses, netProfit, activeProjects, completedProjects, totalBills: billsInRange.length, pendingPayments },
            charts: { incomeExpenseChartData, categoryDistributionData, projectPerformanceData, billStatusData },
            tables: { recentActivities, projectSummaryTable }
        };
    }, [state, startDate, endDate, appState]);

    const controlClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold font-display">Overall Dashboard</h1>
                <div className="flex items-center gap-4">
                    <div><label className="text-xs text-gov-grey">From</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={controlClasses} /></div>
                    <div><label className="text-xs text-gov-grey">To</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={controlClasses} /></div>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                <KPICard title="Total Projects" value={dashboardData.kpis.totalProjects} icon={<KpiProjectsIcon/>} isCurrency={false} />
                <KPICard title="Total Income" value={dashboardData.kpis.totalIncome} icon={<KpiIncomeIcon/>} colorClass="text-gov-success" />
                <KPICard title="Total Expenses" value={dashboardData.kpis.totalExpenses} icon={<KpiExpenseIcon/>} colorClass="text-gov-danger" />
                <KPICard title="Net Profit/Loss" value={dashboardData.kpis.netProfit} icon={<KpiProfitIcon/>} colorClass={dashboardData.kpis.netProfit >= 0 ? 'text-gov-success' : 'text-gov-danger'} />
                <KPICard title="Bills Raised" value={dashboardData.kpis.totalBills} icon={<KpiBillsIcon/>} isCurrency={false} />
                <KPICard title="Pending Payments" value={dashboardData.kpis.pendingPayments} icon={<KpiPendingIcon/>} colorClass="text-yellow-500" />
                <KPICard title="Active Projects" value={dashboardData.kpis.activeProjects} icon={<KpiProjectsIcon/>} isCurrency={false} />
                <KPICard title="Completed Projects" value={dashboardData.kpis.completedProjects} icon={<KpiProjectsIcon/>} isCurrency={false} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Income vs Expenses (Monthly)"><IncomeExpenseChart data={dashboardData.charts.incomeExpenseChartData} theme={theme} /></Card>
                <Card title="Expense Distribution"><ExpenseBreakdownPie data={dashboardData.charts.categoryDistributionData} theme={theme} onSliceClick={() => {}} /></Card>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <Card title="Recent Activity" className="lg:col-span-2">
                    <div className="space-y-3">
                        {dashboardData.tables.recentActivities.map(act => (
                            <div key={act.id} className="flex justify-between items-center text-sm p-2 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                <div><span className="font-semibold">{act.type}:</span> {act.desc}</div>
                                <div className="text-xs text-gov-grey flex-shrink-0 ml-4">{state.projects.find(p=>p.id===act.project_id)?.name}</div>
                            </div>
                        ))}
                    </div>
                </Card>
                <Card title="Project Performance" className="lg:col-span-3">
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={dashboardData.charts.projectPerformanceData} layout="vertical" margin={{left: 30}}>
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="name" width={100} tick={{fontSize: 12}} axisLine={false} tickLine={false}/>
                            <Tooltip content={<CustomTooltip/>}/>
                            <Bar dataKey="Net Profit" barSize={20} radius={[0,4,4,0]}>
                                {dashboardData.charts.projectPerformanceData.map((entry, index) => <Cell key={index} fill={entry['Net Profit'] >= 0 ? '#10b981' : '#ef4444'}/>)}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Card>
            </div>
            
            <Card title="All Projects Summary" contentClassName="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="text-xs text-gov-grey uppercase bg-gov-surface dark:bg-gray-800/50">
                            <tr>
                                <th className="p-4 text-left">Project Name</th><th className="p-4 text-right">Income (₹)</th>
                                <th className="p-4 text-right">Expenses (₹)</th><th className="p-4 text-right">Net Profit (₹)</th>
                                <th className="p-4">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {dashboardData.tables.projectSummaryTable.map(p => (
                                <tr key={p.id} onClick={() => onViewProject(p.id)} className="even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 cursor-pointer transition-colors">
                                    <td className="p-4 font-semibold">{p.name}</td>
                                    <td className="p-4 text-right font-mono text-gov-success">{formatCurrency(p.totalIncome)}</td>
                                    <td className="p-4 text-right font-mono text-gov-danger">{formatCurrency(p.totalExpenses)}</td>
                                    <td className={`p-4 text-right font-mono font-bold ${p.netResult >= 0 ? 'text-gov-success' : 'text-gov-danger'}`}>{formatCurrency(p.netResult)}</td>
                                    <td className="p-4">{p.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

        </div>
    );
};
