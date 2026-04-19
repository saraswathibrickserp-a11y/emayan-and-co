import React, { useState, useMemo } from 'react';
import { AppStateHook, ProductionRun, MaterialLedgers, FinishedGoods } from '../types';
import { Card } from './Card';
import { formatCurrency, toYYYYMMDD, formatDate, formatNumber } from '../utils/formatters';
import { ProductionDayModal } from './ProductionDayModal';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { useTheme } from '../hooks/useTheme';
import { Spinner } from './Spinner';

export const ProductionCalendarView: React.FC<{ appState: AppStateHook; materialLedgers: MaterialLedgers; finishedGoods: FinishedGoods }> = ({ appState, materialLedgers, finishedGoods }) => {
    const { state } = appState;
    
    // Guard against null state
    if (!state) {
        return <Spinner />;
    }
    
    const [theme] = useTheme();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isDayModalOpen, setIsDayModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    const productionByDate = useMemo(() => {
        return state.productionRuns.reduce((acc, run) => {
            (acc[run.date] = acc[run.date] || []).push(run);
            return acc;
        }, {} as Record<string, ProductionRun[]>);
    }, [state.productionRuns]);

    const maxDailyProduction = useMemo(() => {
        let max = 0;
        (Object.values(productionByDate) as ProductionRun[][]).forEach(runs => {
            const dailyTotal = runs.reduce((sum, r) => sum + r.bricksProduced, 0);
            if (dailyTotal > max) max = dailyTotal;
        });
        return max || 1;
    }, [productionByDate]);
    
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

    const monthlySummary = useMemo(() => {
        const monthStart = toYYYYMMDD(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));
        const monthEnd = toYYYYMMDD(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0));
        const runsInMonth = state.productionRuns.filter(r => r.date >= monthStart && r.date <= monthEnd);
        
        const totalBricks = runsInMonth.reduce((sum, r) => sum + r.bricksProduced, 0);
        const totalCost = runsInMonth.reduce((sum, r) => sum + r.totalMaterialCost, 0);
        const avgCost = totalBricks > 0 ? totalCost / totalBricks : 0;
        
        return { totalBricks, totalCost, avgCost, count: runsInMonth.length };
    }, [currentDate, state.productionRuns]);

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
                            
                            const dayRuns = productionByDate[toYYYYMMDD(cell.date)] || [];
                            const dailyBricks = dayRuns.reduce((sum, r) => sum + r.bricksProduced, 0);
                            const dailyCost = dayRuns.reduce((sum, r) => sum + r.totalMaterialCost, 0);
                            const intensity = dailyBricks > 0 ? Math.min(0.3, (dailyBricks / maxDailyProduction) * 0.3) : 0;
                            const isNotInMonth = cell.date.getMonth() !== currentDate.getMonth();

                            return (
                                <div key={cell.key} onClick={() => handleOpenDayModal(cell.date!)} 
                                    className={`relative group rounded-lg m-1 p-2 min-h-[100px] flex flex-col cursor-pointer transition-all duration-300 ease-out border border-transparent
                                        ${isNotInMonth ? 'opacity-20 pointer-events-none' : 'bg-gray-50/50 dark:bg-dark-content-area/50 hover:bg-white dark:hover:bg-dark-primary/10 hover:border-primary/20 hover:scale-[1.02] hover:shadow-md hover:z-10'}`}
                                    style={{ backgroundColor: !isNotInMonth && dailyBricks > 0 ? (theme === 'dark' ? `rgba(255, 122, 0, ${intensity})` : `rgba(255, 122, 0, ${intensity})`) : undefined }}>
                                    
                                    <span className={`text-sm font-bold ${cell.isToday ? 'text-primary dark:text-dark-primary' : 'text-gray-900 dark:text-dark-text-primary'}`}>
                                        <span className={`inline-block text-center rounded-full w-6 h-6 leading-6 ${cell.isToday ? 'bg-primary dark:bg-dark-primary text-white shadow-sm' : ''}`}>
                                            {cell.date.getDate()}
                                        </span>
                                    </span>
                                    
                                    {dailyBricks > 0 && (
                                        <div className="mt-2 flex-1 flex flex-col justify-end">
                                            <p className="text-[10px] sm:text-xs font-bold text-gray-900 dark:text-dark-text-primary">
                                                {formatNumber(dailyBricks, 0)} bricks
                                            </p>
                                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-tighter">
                                                {formatCurrency(dailyCost).split('.')[0]}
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
                 <Card title="Monthly Summary">
                    <div className="space-y-4">
                        <div>
                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">Total Produced</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary">{formatNumber(monthlySummary.totalBricks, 0)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">Material Cost</p>
                            <p className="text-2xl font-bold text-amber-600 dark:text-dark-warning">{formatCurrency(monthlySummary.totalCost)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-500 dark:text-dark-text-secondary uppercase font-bold tracking-widest">Avg Cost / Brick</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary">{formatCurrency(monthlySummary.avgCost)}</p>
                        </div>
                    </div>
                </Card>
            </div>
            {isDayModalOpen && selectedDate && (
                <ProductionDayModal 
                    isOpen={isDayModalOpen} 
                    onClose={() => setIsDayModalOpen(false)} 
                    appState={appState} 
                    date={selectedDate}
                    materialLedgers={materialLedgers}
                />
            )}
        </div>
    );
};