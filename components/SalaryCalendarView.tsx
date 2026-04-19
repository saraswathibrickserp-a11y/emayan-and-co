

import React, { useMemo, useState, useEffect } from 'react';
import { AppStateHook } from '../types';
import { toYYYYMMDD } from '../utils/formatters';
import { SalaryListView } from './SalaryListView';
// FIX: Removed direct import of fetchSalaryRecordsByDate
// import { fetchSalaryRecordsByDate } from '../utils/salary'; 

interface SalaryCalendarViewProps {
  appState: AppStateHook;
}

export const SalaryCalendarView: React.FC<SalaryCalendarViewProps> = ({ appState }) => {
  const { state } = appState;
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [salaryRecords, setSalaryRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate calendar grid
  const calendarGrid = useMemo(() => {
    const grid: { key: string; isEmpty: boolean; date?: Date; isToday?: boolean }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    for (let i = 0; i < firstDayOfMonth; i++) grid.push({ key: `empty-${i}`, isEmpty: true });
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      grid.push({
        key: toYYYYMMDD(date),
        isEmpty: false,
        date,
        isToday: date.getTime() === today.getTime(),
      });
    }
    return grid;
  }, [currentDate]);

  const loadDailyRecords = async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      // FIX: Use appState.getSalaryRecordsByDate instead of direct utility function
      const data = await appState.getSalaryRecordsByDate(date); 
      setSalaryRecords(data || []);
    } catch (e: any) {
      setError(e.message || 'Failed to sync with database');
    } finally {
      setLoading(false);
    }
  };

  const handleDayClick = (date: Date) => {
    const dateStr = toYYYYMMDD(date);
    setSelectedDate(dateStr);
    setIsModalOpen(true);
    loadDailyRecords(dateStr);
  };

  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
  };

  return (
    <div className="bg-white dark:bg-dark-card rounded-2xl shadow-main border border-border dark:border-dark-border p-6">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={() => changeMonth(-1)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-dark-border rounded-lg transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <h2 className="text-xl font-bold font-display text-text-primary dark:text-dark-text-primary">
          {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </h2>
        <button 
          onClick={() => changeMonth(1)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-dark-border rounded-lg transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-3 sm:gap-4">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => (
          <div key={d} className="text-[10px] font-black uppercase text-center text-text-secondary tracking-widest">{d}</div>
        ))}
        {calendarGrid.map((cell) =>
          cell.isEmpty ? (
            <div key={cell.key} className="aspect-square" />
          ) : (
            <button
              key={cell.key}
              className={`aspect-square rounded-xl flex items-center justify-center border transition-all duration-200 group
                ${cell.isToday 
                  ? 'bg-primary border-primary text-white shadow-glow-primary' 
                  : 'bg-gray-50 dark:bg-dark-content-area/50 border-border dark:border-dark-border hover:border-primary/50 hover:bg-primary/5 dark:hover:bg-dark-primary/10'}`}
              onClick={() => cell.date && handleDayClick(cell.date)}
            >
              <span className={`text-sm font-bold ${!cell.isToday ? 'text-text-primary dark:text-dark-text-primary' : ''}`}>
                {cell.date?.getDate()}
              </span>
            </button>
          )
        )}
      </div>

      {isModalOpen && selectedDate && (
        <SalaryListView
          date={selectedDate}
          onClose={() => setIsModalOpen(false)}
          records={salaryRecords}
          loading={loading}
          error={error}
          refresh={() => loadDailyRecords(selectedDate)}
          workers={state.workers}
          appState={appState}
        />
      )}
    </div>
  );
};