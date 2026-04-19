

import React, { useState, useMemo } from 'react';
import { AppStateHook, Expense, ExpenseCategory } from '../../types';
import { Card } from '../../components/Card';
import { ExpenseModal } from '../../components/ExpenseModal';
import { formatCurrency, toYYYYMMDD, formatDate } from '../../utils/formatters';
import { EXPENSE_CATEGORIES } from '../../constants';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from '../../hooks/useTheme';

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
    'Current Bill': 'bg-teal-500',
    'Workers Salary': 'bg-emerald-500',
    'Lorry Drivers Salary': 'bg-amber-500',
    'Lorry Rent': 'bg-purple-500',
    'Worker’s Transport Fare': 'bg-green-500',
    'Brick Damage': 'bg-orange-500',
    'Others': 'bg-gray-500',
};

const CHART_COLORS = ['#FF7A00', '#8B5CF6', '#14B8A6', '#F59E0B', '#10B981', '#EF4444'];

export const ExpensesCalendarView: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state } = appState;
    const [theme] = useTheme();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'All'>('All');
    const [searchText, setSearchText] = useState('');
    const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
    const [isAnimating, setIsAnimating] = useState(false);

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
        } else { // Week view
            const startOfWeek = new Date(currentDate);
            startOfWeek.setDate(currentDate.getDate() - currentDate.getDay()); // Sunday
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

        // FIX: Add initial value to reduce call to fix untyped function call error.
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
        setIsAnimating(true);
        setTimeout(() => {
            setCurrentDate(prev => {
                const newDate = new Date(prev);
                if (viewMode === 'month') {
                    newDate.setMonth(prev.getMonth() + offset);
                } else {
                    newDate.setDate(prev.getDate() + offset * 7);
                }
                return newDate;
            });
            setIsAnimating(false);
        }, 150);
    };
    
    const handleToday = () => {
        if (currentDate.toDateString() !== new Date().toDateString()) {
            setIsAnimating(true);
            setTimeout(() => {
                setCurrentDate(new Date());
                setIsAnimating(false);
            }, 150);
        }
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


    const inputClasses = "block w-full px-3 py-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-dark-primary focus:border-transparent transition-all";
    const navButtonClasses = "p-2 rounded-lg bg-white dark:bg-dark-card hover:bg-primary/10 dark:hover:bg-dark-primary/20 border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary hover:text-primary dark:hover:text-dark-primary transition-all duration-200";
    const viewButtonClasses = (isActive: boolean) => `px-3 py-1.5 text-sm font-semibold rounded-md transition-colors duration-200 ${isActive ? 'bg-primary dark:bg-dark-primary text-white' : 'bg-gray-200 dark:bg-dark-border text-text-secondary dark:text-dark-text-secondary hover:bg-gray-300 dark:hover:bg-dark-border/80'}`;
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
                <div className="bg-white dark:bg-dark-card/80 dark:backdrop-blur-lg rounded-xl border border-border dark:border-dark-border shadow-main p-4 sm:p-6">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-4">
                        <div className="flex items-center gap-2">
                            <button onClick={() => handleDateChange(-1)} className={navButtonClasses} aria-label="Previous Period">
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                            </button>
                             <button onClick={handleToday} className={`${navButtonClasses} font-semibold px-4`}>Today</button>
                            <button onClick={() => handleDateChange(1)} className={navButtonClasses} aria-label="Next Period">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                            </button>
                        </div>
                        <h2 className="text-xl font-bold text-text-primary dark:text-dark-text-primary text-center">{headerTitle}</h2>
                        <div className="p-1 bg-gray-100 dark:bg-dark-content-area rounded-lg border border-border dark:border-dark-border flex">
                            <button onClick={() => setViewMode('month')} className={viewButtonClasses(viewMode === 'month')}>Month</button>
                            <button onClick={() => setViewMode('week')} className={viewButtonClasses(viewMode === 'week')}>Week</button>
                        </div>
                    </div>
                     <div className="flex items-center space-x-2 mb-4">
                        <input type="search" placeholder="Search expenses..." value={searchText} onChange={e => setSearchText(e.target.value)} className={`${inputClasses} max-w-xs`} />
                         <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value as any)} className={`${inputClasses} max-w-xs`}>
                            <option value="All">All Categories</option>
                            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>

                    {/* Calendar Grid */}
                    <div className={`grid ${viewMode === 'month' ? 'grid-cols-7' : 'grid-cols-1 sm:grid-cols-7'} transition-opacity duration-150 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
                        {viewMode === 'month' && ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="p-2 text-center font-bold text-text-secondary dark:text-dark-text-secondary text-xs sm:text-sm">{day}</div>
                        ))}
                         {viewMode === 'week' && calendarGrid.map(cell => !cell.isEmpty && cell.date && (
                            <div key={cell.key+"-header"} className="p-2 text-center font-bold text-text-secondary dark:text-dark-text-secondary text-xs sm:text-sm">
                                {cell.date.toLocaleDateString('default', { weekday: 'short' })}
                            </div>
                        ))}
                        
                        {calendarGrid.map(cell => {
                            if (cell.isEmpty || !cell.date) return <div key={cell.key} className="border-t border-border dark:border-dark-border"></div>;
                            
                            const dayExpenses = expensesByDate[toYYYYMMDD(cell.date)] || [];
                            const isNotInMonth = viewMode === 'month' && cell.date.getMonth() !== currentDate.getMonth();

                            return (
                                <div key={cell.key} onClick={() => handleOpenModal(cell.date!)} 
                                    className={`relative group rounded-lg m-1 p-2 min-h-[100px] flex flex-col cursor-pointer transition-all duration-300 ease-out 
                                        ${isNotInMonth ? 'opacity-30' : 'bg-gray-50 dark:bg-dark-content-area border border-border dark:border-dark-border'} 
                                        hover:bg-primary/10 dark:hover:bg-dark-primary/10 hover:border-primary/50 dark:hover:border-dark-primary/50 hover:scale-105 hover:shadow-2xl hover:shadow-primary/20 dark:hover:shadow-dark-primary/20 hover:z-10`}>
                                    
                                    <span className={`text-sm font-bold ${cell.isToday ? 'text-primary dark:text-dark-primary' : 'text-text-primary dark:text-dark-text-primary'} ${isNotInMonth ? 'text-text-secondary dark:text-dark-text-secondary' : ''}`}>
                                        <span className={`inline-block text-center rounded-full w-6 h-6 leading-6 ${cell.isToday ? 'bg-primary dark:bg-dark-primary text-white dark:shadow-glow-primary-dark' : ''}`}>
                                            {cell.date.getDate()}
                                        </span>
                                    </span>
                                    
                                    {!isNotInMonth && (
                                        <div className="mt-2 flex-1 flex flex-wrap gap-1 items-start content-start">
                                            {dayExpenses.slice(0, 3).map(exp => (
                                                <div key={exp.id} className="relative group/dot" onClick={(e) => { e.stopPropagation(); handleOpenModal(cell.date!, exp); }}>
                                                    <div className={`w-2.5 h-2.5 rounded-full ${categoryColors[exp.category] || categoryColors['Others']}`}></div>
                                                    <div className="absolute bottom-full mb-2 w-max max-w-xs hidden group-hover/dot:block bg-white dark:bg-dark-card text-text-primary dark:text-dark-text-primary text-xs p-2 rounded-lg shadow-xl z-20 border border-border dark:border-dark-border">
                                                        <p className="font-bold">{(categoryIcons[exp.category] || categoryIcons['Others'])} {exp.title}</p>
                                                        {exp.category === 'Brick Damage' && exp.damagedBricks && (
                                                            <p className="text-xs text-orange-600 dark:text-orange-400">({exp.damagedBricks} bricks damaged)</p>
                                                        )}
                                                        <p className="text-primary dark:text-dark-primary">{formatCurrency(exp.amount)}</p>
                                                    </div>
                                                </div>
                                            ))}
                                            {dayExpenses.length > 3 && (
                                                <div className="w-full text-xs text-primary dark:text-dark-primary font-semibold mt-1">+{dayExpenses.length - 3} more</div>
                                            )}
                                        </div>
                                    )}
                                     <button className="absolute bottom-2 right-2 w-6 h-6 rounded-full bg-primary/10 dark:bg-dark-primary/20 text-primary dark:text-dark-primary items-center justify-center font-bold text-lg opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex">+</button>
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
                            <p className="text-sm text-text-secondary dark:text-dark-text-secondary">Total Expenses</p>
                            <p className="text-3xl font-bold text-negative dark:text-dark-negative">{formatCurrency(summaryData.total)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-text-secondary dark:text-dark-text-secondary">Daily Average</p>
                            <p className="text-xl font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(summaryData.dailyAvg)}</p>
                        </div>
                    </div>
                </Card>
                 <Card title="Breakdown by Category">
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie data={summaryData.pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={80} paddingAngle={3} labelLine={false}>
                                {summaryData.pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                            </Pie>
                            <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={tooltipContentStyle}/>
                            <Legend wrapperStyle={{fontSize: "12px", color: theme === 'dark' ? '#b0b0b0' : '#6B7280' }}/>
                        </PieChart>
                    </ResponsiveContainer>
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