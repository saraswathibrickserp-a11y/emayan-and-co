import React, { useState, useMemo } from 'react';
import { AppStateHook, Expense, ExpenseCategory } from '../types';
import { Card } from './Card';
import { ExpenseModal } from './ExpenseModal';
import { formatCurrency, toYYYYMMDD, formatDate } from '../utils/formatters';
import { EXPENSE_CATEGORIES } from '../constants';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from '../hooks/useTheme';
import { Spinner } from './Spinner';

const categoryIcons: Record<string, string> = {
    'Snacks': '🥨',
    'Current Bill': '💡',
    'Workers Salary': '👷',
    'Lorry Drivers Salary': '🚚',
    'Lorry Rent': '🏠',
    'Worker’s Transport Fare': '🚌',
    'Brick Damage': '🧱',
    'Others': '📁',
};

const categoryColors: Record<string, string> = {
    'Snacks': 'bg-pink-500',
    'Current Bill': 'bg-cyan-500',
    'Workers Salary': 'bg-blue-500',
    'Lorry Drivers Salary': 'bg-indigo-500',
    'Lorry Rent': 'bg-purple-500',
    'Worker’s Transport Fare': 'bg-green-500',
    'Brick Damage': 'bg-orange-500',
    'Others': 'bg-gray-500',
};

const CHART_COLORS = ['#FF7A00', '#2563EB', '#0891B2', '#F59E0B', '#10B981', '#EF4444'];

export const ExpensesCalendarView: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state } = appState;
    
    // Guard against null state
    if (!state) {
        return <Spinner />;
    }
    
    const [theme] = useTheme();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'All'>('All');
    const [searchText, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

    const expensesByDate = useMemo(() => {
        const filteredExpenses = state.expenses.filter(expense => {
            const categoryMatch = categoryFilter === 'All' || expense.category === categoryFilter;
            const searchMatch = !searchText || 
                                expense.title.toLowerCase().includes(searchText.toLowerCase()) || 
                                (expense.notes && expense.notes.toLowerCase().includes(searchText.toLowerCase()));
            return categoryMatch && searchMatch;
        });

        return filteredExpenses.reduce((acc, expense) => {
            (acc[expense.date] = acc[expense.date] || []).push(expense);
            return acc;
        }, {} as Record<string, Expense[]>);
    }, [state.expenses, categoryFilter, searchText]);
    
    const calendarGrid = useMemo(() => {
        const grid: {key: string, isEmpty: boolean, date?: Date, isToday?: boolean}[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (viewMode === 'month') {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();
            const firstDayOfMonth = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            for (let i = 0; i < firstDayOfMonth; i++) {
                grid.push({ key: `empty-start-${i}`, isEmpty: true });
            }
            for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(year, month, day);
                grid.push({ 
                    key: date.toISOString(), 
                    isEmpty: false, 
                    date,
                    isToday: date.getTime() === today.getTime()
                });
            }
        } else {
            const startOfWeek = new Date(currentDate);
            startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
             for (let i = 0; i < 7; i++) {
                const date = new Date(startOfWeek);
                date.setDate(startOfWeek.getDate() + i);
                grid.push({
                    key: date.toISOString(),
                    isEmpty: false,
                    date,
                    isToday: date.getTime() === today.getTime()
                });
            }
        }
        return grid;
    }, [currentDate, viewMode]);

    const summaryData = useMemo(() => {
        const monthStart = toYYYYMMDD(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));
        const monthEnd = toYYYYMMDD(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0));
        const expensesInMonth = state.expenses.filter(e => e.date >= monthStart && e.date <= monthEnd);
        const total = expensesInMonth.reduce((sum, e) => sum + e.amount, 0);

        const byCategory: Record<string, { name: string, value: number }> = expensesInMonth.reduce((acc, e) => {
            if (!acc[e.category]) {
                acc[e.category] = { name: e.category, value: 0 };
            }
            acc[e.category].value += e.amount;
            return acc;
        }, {} as Record<string, { name: string; value: number }>);
        
        const pieData = Object.values(byCategory).sort((a: any,b: any) => b.value - a.value);
        const elapsedDays = (new Date().getMonth() === currentDate.getMonth()) ? new Date().getDate() : new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
        const dailyAvg = total > 0 ? total / elapsedDays : 0;
        return { total, pieData, dailyAvg };
    }, [currentDate, state.expenses]);

    const handleOpenModal = (date: Date, expense: Expense | null = null) => {
        setSelectedDate(toYYYYMMDD(date));
        setExpenseToEdit(expense);
        setIsModalOpen(true);
    };

    const handleDateChange = (offset: number) => {
        setCurrentDate(prev => {
            const newDate = new Date(prev);
            if (viewMode === 'month') {
                newDate.setMonth(prev.getMonth() + offset);
            } else {
                newDate.setDate(prev.getDate() + offset * 7);
            }
            return newDate;
        });
    };
    
    const handleToday = () => {
        setCurrentDate(new Date());
    };
    
    const headerTitle = useMemo(() => {
        if (viewMode === 'month') {
            return currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
        }
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        if (startOfWeek.getMonth() === endOfWeek.getMonth()) {
            return `${startOfWeek.getDate()} - ${endOfWeek.getDate()}, ${endOfWeek.toLocaleString('default', { month: 'long', year: 'numeric' })}`;
        }
        return `${startOfWeek.getDate()} ${startOfWeek.toLocaleString('default', { month: 'short' })} - ${endOfWeek.getDate()} ${endOfWeek.toLocaleString('default', { month: 'short' })}, ${endOfWeek.getFullYear()}`;
    }, [currentDate, viewMode]);


    const inputClasses = "block w-full px-3 py-2 bg-white dark:bg-dark-content-area border border-gray-200 dark:border-dark-border rounded-lg text-gray-900 dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-gray-400";
    const navButtonClasses = "p-2 rounded-lg bg-white dark:bg-dark-card hover:bg-gray-50 dark:hover:bg-dark-primary/20 border border-gray-200 dark:border-dark-border text-gray-600 dark:text-dark-text-secondary hover:text-primary dark:hover:text-dark-primary transition-all duration-200 shadow-sm";
    const viewButtonClasses = (isActive: boolean) => `px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest rounded-md transition-all duration-200 ${isActive ? 'bg-primary dark:bg-dark-primary text-white shadow-md' : 'text-gray-500 dark:text-dark-text-secondary hover:text-gray-900 dark:hover:text-dark-text-primary'}`;
    const tooltipContentStyle = { 
        backgroundColor: theme === 'dark' ? 'rgba(30, 30, 30, 0.85)' : 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        borderColor: theme === 'dark' ? '#333333' : '#E5E7EB',
        color: theme === 'dark' ? '#ffffff' : '#0F172A', 
        borderRadius: '0.5rem',
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-9">
                <div className="bg-white dark:bg-dark-card/80 dark:backdrop-blur-lg rounded-2xl border border-gray-100 dark:border-dark-border shadow-sm p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                            <button onClick={() => handleDateChange(-1)} className={navButtonClasses} aria-label="Previous Period">
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                            </button>
                             <button onClick={handleToday} className={`${navButtonClasses} font-bold uppercase tracking-widest text-[10px] px-4`}>Today</button>
                            <button onClick={() => handleDateChange(1)} className={navButtonClasses} aria-label="Next Period">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                            </button>
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text-primary text-center tracking-tight">{headerTitle}</h2>
                        <div className="flex items-center gap-2">
                             <div className="p-1 bg-gray-50 dark:bg-dark-content-area rounded-lg border border-gray-100 dark:border-dark-border flex">
                                <button onClick={() => setViewMode('month')} className={viewButtonClasses(viewMode === 'month')}>Month</button>
                                <button onClick={() => setViewMode('week')} className={viewButtonClasses(viewMode === 'week')}>Week</button>
                            </div>
                        </div>
                    </div>
                     <div className="flex items-center space-x-3 mb-6">
                        <div className="relative flex-1 max-w-xs">
                            <input type="search" placeholder="Search expenses..." value={searchText} onChange={e => setSearchTerm(e.target.value)} className={inputClasses} />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                            </div>
                        </div>
                        <div className="relative flex-1 max-w-xs">
                            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value as any)} className={inputClasses}>
                                <option value="All">All Categories</option>
                                {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                            </div>
                        </div>
                    </div>

                    <div className={`grid ${viewMode === 'month' ? 'grid-cols-7' : 'grid-cols-1 sm:grid-cols-7'}`}>
                        {viewMode === 'month' && ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="p-2 text-center font-bold text-gray-400 dark:text-dark-text-secondary text-[10px] uppercase tracking-widest">{day}</div>
                        ))}
                         {viewMode === 'week' && calendarGrid.map(cell => !cell.isEmpty && cell.date && (
                            <div key={cell.key+"-header"} className="p-2 text-center font-bold text-gray-400 dark:text-dark-text-secondary text-[10px] uppercase tracking-widest">
                                {cell.date.toLocaleDateString('default', { weekday: 'short' })}
                            </div>
                        ))}
                        
                        {calendarGrid.map(cell => {
                            if (cell.isEmpty || !cell.date) return <div key={cell.key} className="border-t border-gray-50 dark:border-dark-border"></div>;
                            
                            const dayExpenses = expensesByDate[toYYYYMMDD(cell.date)] || [];
                            const isNotInMonth = viewMode === 'month' && cell.date.getMonth() !== currentDate.getMonth();

                            return (
                                <div key={cell.key} onClick={() => handleOpenModal(cell.date!)} 
                                    className={`relative group rounded-xl m-1 p-2 min-h-[110px] flex flex-col cursor-pointer transition-all duration-300 ease-out border
                                        ${isNotInMonth ? 'opacity-30 bg-transparent border-transparent' : 'bg-white dark:bg-dark-content-area border-gray-100 dark:border-dark-border shadow-sm'} 
                                        hover:bg-primary/5 dark:hover:bg-dark-primary/10 hover:border-primary/30 dark:hover:border-dark-primary/50 hover:scale-[1.02] hover:shadow-lg hover:z-10`}>
                                    
                                    <div className="flex justify-between items-start">
                                        <span className={`text-xs font-bold ${cell.isToday ? 'text-primary dark:text-dark-primary' : 'text-gray-900 dark:text-dark-text-primary'} ${isNotInMonth ? 'text-gray-400 dark:text-dark-text-secondary' : ''}`}>
                                            <span className={`inline-block text-center rounded-lg w-7 h-7 leading-7 ${cell.isToday ? 'bg-primary dark:bg-dark-primary text-white shadow-md' : ''}`}>
                                                {cell.date.getDate()}
                                            </span>
                                        </span>
                                        {dayExpenses.length > 0 && !isNotInMonth && (
                                            <span className="text-[9px] font-bold text-rose-500 bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 rounded-md">
                                                {formatCurrency(dayExpenses.reduce((s, e) => s + e.amount, 0)).replace('₹', '')}
                                            </span>
                                        )}
                                    </div>
                                    
                                    {!isNotInMonth && (
                                        <div className="mt-2 flex-1 flex flex-wrap gap-1.5 items-start content-start">
                                            {dayExpenses.slice(0, 4).map(exp => (
                                                <div key={exp.id} className="relative group/dot" onClick={(e) => { e.stopPropagation(); handleOpenModal(cell.date!, exp); }}>
                                                    <div className={`w-2.5 h-2.5 rounded-full shadow-sm border border-white/20 ${categoryColors[exp.category] || categoryColors['Others']}`}></div>
                                                    <div className="absolute bottom-full mb-2 w-max max-w-xs hidden group-hover/dot:block bg-white dark:bg-dark-card text-gray-900 dark:text-dark-text-primary text-[10px] p-2.5 rounded-xl shadow-2xl z-20 border border-gray-100 dark:border-dark-border min-w-[120px]">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="text-sm">{(categoryIcons[exp.category] || categoryIcons['Others'])}</span>
                                                            <p className="font-bold truncate">{exp.title}</p>
                                                        </div>
                                                        {exp.category === 'Brick Damage' && exp.damagedBricks && (
                                                            <p className="text-[9px] text-orange-600 dark:text-orange-400 mb-1 font-medium">({exp.damagedBricks} bricks damaged)</p>
                                                        )}
                                                        <p className="text-rose-600 dark:text-dark-primary font-bold font-mono">{formatCurrency(exp.amount)}</p>
                                                    </div>
                                                </div>
                                            ))}
                                            {dayExpenses.length > 4 && (
                                                <div className="text-[9px] text-primary dark:text-dark-primary font-bold bg-primary/5 px-1 rounded-md">+{dayExpenses.length - 4}</div>
                                            )}
                                        </div>
                                    )}
                                     <button className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-primary text-white shadow-lg items-center justify-center font-bold text-lg opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 hidden sm:flex">
                                        <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4"/></svg>
                                     </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            <div className="lg:col-span-3 space-y-6">
                 <Card title="Monthly Summary" contentClassName="p-6">
                    <div className="space-y-6">
                        <div className="p-4 bg-rose-50/50 dark:bg-dark-negative/10 rounded-2xl border border-rose-100/50 dark:border-dark-negative/20">
                            <p className="text-[10px] font-bold text-rose-500 dark:text-dark-text-secondary uppercase tracking-widest mb-1">Total Expenses</p>
                            <p className="text-3xl font-bold text-rose-600 dark:text-dark-negative font-mono tracking-tight">{formatCurrency(summaryData.total)}</p>
                        </div>
                        <div className="p-4 bg-gray-50/50 dark:bg-dark-content-area rounded-2xl border border-gray-100/50 dark:border-dark-border">
                            <p className="text-[10px] font-bold text-gray-500 dark:text-dark-text-secondary uppercase tracking-widest mb-1">Daily Average</p>
                            <p className="text-xl font-bold text-gray-900 dark:text-dark-text-primary font-mono tracking-tight">{formatCurrency(summaryData.dailyAvg)}</p>
                        </div>
                    </div>
                </Card>
                 <Card title="Breakdown by Category" contentClassName="p-0 pb-4">
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={summaryData.pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} labelLine={false}>
                                    {summaryData.pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} stroke="none" />)}
                                </Pie>
                                <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={tooltipContentStyle} />
                                <Legend wrapperStyle={{fontSize: "10px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em", paddingTop: "20px"}}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>
            {isModalOpen && selectedDate && (
                <ExpenseModal 
                    isOpen={isModalOpen} 
                    onClose={() => setIsModalOpen(false)} 
                    appState={appState} 
                    date={selectedDate!} 
                    expense={expenseToEdit}
                    keepOpenOnAdd={true}
                    showDateField={true}
                />
            )}
        </div>
    );
};