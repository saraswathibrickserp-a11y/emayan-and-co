import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, Ledger } from '../types';
import { formatCurrency, toYYYYMMDD } from '../utils/formatters';
import { motion } from 'framer-motion';

interface LedgerCalendarViewProps {
    project: Project;
    appState: GovAppStateHook;
    onAddLedger: (date: string) => void;
    onEditLedger: (ledger: Ledger) => void;
}

const ChevronLeft = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>;
const ChevronRight = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>;

export const LedgerCalendarView: React.FC<LedgerCalendarViewProps> = ({ project, appState, onAddLedger, onEditLedger }) => {
    const { state } = appState;
    const [currentDate, setCurrentDate] = useState(new Date());

    // Map ledgers by date string YYYY-MM-DD
    const ledgerMap = useMemo(() => {
        const map = new Map<string, { expenses_total: number; credit: number; firstLedger: Ledger }>();
        state.ledgers.forEach(l => {
            if (l.project_id === project.id) {
                const dateKey = l.date.split('T')[0];
                const existing = map.get(dateKey);
                if (existing) {
                    map.set(dateKey, {
                        expenses_total: existing.expenses_total + (l.expenses_total || 0),
                        credit: existing.credit + (l.credit || 0),
                        firstLedger: existing.firstLedger // Keep first one for editing
                    });
                } else {
                    map.set(dateKey, {
                        expenses_total: l.expenses_total || 0,
                        credit: l.credit || 0,
                        firstLedger: l
                    });
                }
            }
        });
        return map;
    }, [state.ledgers, project.id]);

    const handlePrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const handleNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    const handleToday = () => setCurrentDate(new Date());

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun

    const days = [];
    // Pad start of month
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
        days.push({ date: new Date(year, month - 1, prevMonthLastDay - i), isCurrentMonth: false });
    }
    // Days of current month
    for (let i = 1; i <= daysInMonth; i++) {
        days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    // Pad end of month to fill 6 rows (42 cells)
    const remainingCells = 42 - days.length;
    for (let i = 1; i <= remainingCells; i++) {
        days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return (
        <div className="flex flex-col h-full bg-white dark:bg-dark-card rounded-3xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            
            {/* Calendar Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </h2>
                    <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                        <button onClick={handlePrevMonth} className="p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-md transition-colors text-gray-600 dark:text-gray-400"><ChevronLeft/></button>
                        <button onClick={handleToday} className="px-3 py-1 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 rounded-md transition-colors">Today</button>
                        <button onClick={handleNextMonth} className="p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-md transition-colors text-gray-600 dark:text-gray-400"><ChevronRight/></button>
                    </div>
                </div>
                
                <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-gray-500">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-gov-orange"></div>
                        <span>Has Entry</span>
                    </div>
                </div>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
                    <div key={i} className="py-3 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest border-r last:border-r-0 border-gray-100 dark:border-gray-800">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-7 grid-rows-6 h-full min-h-[600px]">
                    {days.map((dayObj, idx) => {
                        const { date, isCurrentMonth } = dayObj;
                        const dateStr = toYYYYMMDD(date);
                        const isToday = new Date().toDateString() === date.toDateString();
                        const dayData = ledgerMap.get(dateStr);
                        const hasData = dayData && (dayData.expenses_total > 0 || dayData.credit > 0);

                        return (
                            <div
                                key={idx}
                                onClick={() => {
                                    if (dayData) onEditLedger(dayData.firstLedger);
                                    else onAddLedger(dateStr);
                                }}
                                className={`
                                    relative group flex flex-col p-3 border-r border-b border-gray-100 dark:border-gray-800 transition-colors cursor-pointer
                                    ${idx % 7 === 6 ? 'border-r-0' : ''}
                                    ${idx >= 35 ? 'border-b-0' : ''}
                                    ${!isCurrentMonth ? 'bg-gray-50/30 dark:bg-gray-900/10' : 'bg-white dark:bg-transparent'}
                                    hover:bg-gray-50 dark:hover:bg-gray-800/40
                                `}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className={`
                                        text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full transition-colors
                                        ${isToday 
                                            ? 'bg-gov-orange text-white shadow-md' 
                                            : isCurrentMonth ? 'text-gray-900 dark:text-gray-100' : 'text-gray-300 dark:text-gray-600'}
                                    `}>
                                        {date.getDate()}
                                    </span>
                                    {hasData && (
                                        <div className="w-1.5 h-1.5 rounded-full bg-gov-orange"></div>
                                    )}
                                </div>

                                <div className="flex-1 flex flex-col justify-end gap-1">
                                    {dayData && dayData.expenses_total > 0 && (
                                        <div className="bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-md border border-red-100 dark:border-red-900/30">
                                            <p className="text-[10px] font-bold text-red-700 dark:text-red-300 truncate">
                                                Exp: {formatCurrency(dayData.expenses_total).replace('Rs ', '₹')}
                                            </p>
                                        </div>
                                    )}
                                    {dayData && dayData.credit > 0 && (
                                        <div className="bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-md border border-green-100 dark:border-green-900/30">
                                            <p className="text-[10px] font-bold text-green-700 dark:text-green-300 truncate">
                                                Cr: {formatCurrency(dayData.credit).replace('Rs ', '₹')}
                                            </p>
                                        </div>
                                    )}
                                    {!dayData && isCurrentMonth && (
                                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex justify-center py-1">
                                            <span className="text-[10px] font-bold text-gov-orange uppercase tracking-tighter">+ Add Entry</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};