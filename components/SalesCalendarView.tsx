import React, { useState, useMemo } from 'react';
import { AppStateHook, Sale, FinishedGoods } from '../types';
import { Card } from './Card';
import { toYYYYMMDD, formatDate, formatCurrency, formatNumber } from '../utils/formatters';
import { SalesDayModal } from './SalesDayModal';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from '../hooks/useTheme';
import { Spinner } from './Spinner';

const CHART_COLORS = ['#FF7A00', '#22C55E', '#F59E0B', '#6366F1'];

export const SalesCalendarView: React.FC<{ appState: AppStateHook; finishedGoods: FinishedGoods }> = ({ appState, finishedGoods }) => {
    const { state } = appState;
    
    // Guard against null state
    if (!state) {
        return <Spinner />;
    }
    
    const [theme] = useTheme();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isDayModalOpen, setIsDayModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    const salesByDate = useMemo(() => {
        return state.sales.reduce((acc, sale) => {
            (acc[sale.date] = acc[sale.date] || []).push(sale);
            return acc;
        }, {} as Record<string, Sale[]>);
    }, [state.sales]);
    
    const calendarGrid = useMemo(() => {
        const grid: {key: string, isEmpty: boolean, date?: Date, isToday?: boolean}[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDayOfMonth; i++) grid.push({ key: `empty-${i}`, isEmpty: true });
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            grid.push({ key: date.toISOString(), isEmpty: false, date, isToday: date.getTime() === today.getTime() });
        }
        return grid;
    }, [currentDate]);

    const summaryData = useMemo(() => {
        const monthStart = toYYYYMMDD(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));
        const monthEnd = toYYYYMMDD(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0));
        const salesInMonth = state.sales.filter(s => s.date >= monthStart && s.date <= monthEnd);
        
        const totalBilled = salesInMonth.reduce((sum, s) => sum + s.amount, 0);
        const totalBricks = salesInMonth.reduce((sum, s) => sum + (s.bricksSold || 0), 0);
        const totalCollected = salesInMonth.reduce((sum, s) => sum + s.payments.reduce((pSum, p) => pSum + p.amount, 0), 0);
        
        const statusData = [
            { name: 'Paid', value: salesInMonth.filter(s => s.paymentStatus === 'Paid').length },
            { name: 'Partial', value: salesInMonth.filter(s => s.paymentStatus === 'Partially Paid').length },
            { name: 'Unpaid', value: salesInMonth.filter(s => s.paymentStatus === 'Unpaid').length },
        ].filter(d => d.value > 0);

        return { totalBilled, totalBricks, totalCollected, statusData };
    }, [currentDate, state.sales]);

    const handleOpenDayModal = (date: Date) => {
        setSelectedDate(toYYYYMMDD(date));
        setIsDayModalOpen(true);
    };

    const handleDateChange = (offset: number) => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };
    
    const handleToday = () => {
        setCurrentDate(new Date());
    };
    
    const headerTitle = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    const navButtonClasses = "p-2 rounded-lg bg-white dark:bg-dark-card hover:bg-gray-50 dark:hover:bg-dark-border border border-gray-200 dark:border-dark-border text-gray-600 dark:text-dark-text-secondary transition-all shadow-sm";

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-9">
                <div className="bg-white dark:bg-dark-card/80 dark:backdrop-blur-lg rounded-xl border border-gray-100 dark:border-dark-border shadow-sm p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                            <button onClick={() => handleDateChange(-1)} className={navButtonClasses}>
                                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
                            </button>
                            <button onClick={handleToday} className={`${navButtonClasses} font-bold uppercase tracking-widest text-[10px] px-4`}>Today</button>
                            <button onClick={() => handleDateChange(1)} className={navButtonClasses}>
                                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                            </button>
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text-primary tracking-tight">{headerTitle}</h2>
                        <div className="w-24 hidden sm:block"></div> 
                    </div>

                    <div className={`grid grid-cols-7`}>
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="p-2 text-center font-bold text-gray-400 dark:text-dark-text-secondary text-[10px] uppercase tracking-widest">{day}</div>
                        ))}
                        
                        {calendarGrid.map(cell => {
                            if (cell.isEmpty || !cell.date) return <div key={cell.key} className="border-t border-gray-50 dark:border-dark-border"></div>;
                            
                            const daySales = salesByDate[toYYYYMMDD(cell.date)] || [];
                            const dailyTotal = daySales.reduce((sum, s) => sum + s.amount, 0);
                            const isNotInMonth = cell.date.getMonth() !== currentDate.getMonth();

                            return (
                                <div key={cell.key} onClick={() => handleOpenDayModal(cell.date!)} 
                                    className={`relative group rounded-lg m-1 p-2 min-h-[100px] flex flex-col cursor-pointer transition-all duration-300 ease-out border border-transparent
                                        ${isNotInMonth ? 'opacity-20 pointer-events-none' : 'bg-gray-50/50 dark:bg-dark-content-area/50 hover:bg-white dark:hover:bg-dark-primary/10 hover:border-primary/20 hover:scale-[1.02] hover:shadow-md hover:z-10'}`}>
                                    
                                    <span className={`text-sm font-bold ${cell.isToday ? 'text-primary dark:text-dark-primary' : 'text-gray-900 dark:text-dark-text-primary'}`}>
                                        <span className={`inline-block text-center rounded-full w-6 h-6 leading-6 ${cell.isToday ? 'bg-primary dark:bg-dark-primary text-white shadow-sm' : ''}`}>
                                            {cell.date.getDate()}
                                        </span>
                                    </span>
                                    
                                    {daySales.length > 0 && (
                                        <div className="mt-2 flex-1 flex flex-col justify-end">
                                            <p className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-dark-positive truncate">
                                                {formatCurrency(dailyTotal).split('.')[0]}
                                            </p>
                                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-tighter">
                                                {daySales.length} {daySales.length === 1 ? 'sale' : 'sales'}
                                            </p>
                                        </div>
                                    )}
                                     <button className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-primary text-white items-center justify-center font-bold text-lg opacity-0 group-hover:opacity-100 transition-all shadow-sm hidden sm:flex">+</button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            <div className="lg:col-span-3 space-y-6">
                 <Card title="Monthly Snapshot">
                    <div className="space-y-4">
                        <div>
                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">Total Sales</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary">{formatCurrency(summaryData.totalBilled)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">Bricks Sold</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary">{formatNumber(summaryData.totalBricks, 0)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">Collected</p>
                            <p className="text-2xl font-bold text-emerald-600 dark:text-dark-positive">{formatCurrency(summaryData.totalCollected)}</p>
                        </div>
                    </div>
                </Card>
                 <Card title="Payment Health">
                    <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={summaryData.statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} cornerRadius={4}>
                                    {summaryData.statusData.map((_, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                                </Pie>
                                <Tooltip 
                                    contentStyle={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FFFFFF', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                                />
                                <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>
            {isDayModalOpen && selectedDate && (
                <SalesDayModal 
                    isOpen={isDayModalOpen} 
                    onClose={() => setIsDayModalOpen(false)} 
                    appState={appState} 
                    date={selectedDate}
                    finishedGoodsStock={finishedGoods.balance}
                />
            )}
        </div>
    );
};