import React, { useState, useMemo } from 'react';
import { AppStateHook, AttendanceRecord, AttendanceStatus, ATTENDANCE_STATUSES } from '../types';
import { Card } from './Card';
import { toYYYYMMDD, formatDate } from '../utils/formatters';
import { AttendanceDayModal } from './AttendanceDayModal';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from '../hooks/useTheme';
import { Spinner } from './Spinner';

const statusIcons: Record<string, React.ReactNode> = {
    'Present': <div className="w-2 h-2 rounded-full bg-positive" />,
    'Absent': <div className="w-2 h-2 rounded-full bg-negative" />,
    'Half Day': <div className="w-2 h-2 rounded-full bg-warning" />,
    'Load': <div className="w-2 h-2 rounded-full bg-indigo-500" />,
    'Production': <div className="w-2 h-2 rounded-full bg-blue-500" />,
    'Loading': <div className="w-2 h-2 rounded-full bg-indigo-500" />,
    'Unloading': <div className="w-2 h-2 rounded-full bg-violet-500" />,
    'Loading & Unloading': <div className="w-2 h-2 rounded-full bg-fuchsia-500" />,
    'Crane': <div className="w-2 h-2 rounded-full bg-rose-500" />,
};

const CHART_COLORS: Record<AttendanceStatus, string> = {
    'Present': '#22C55E', // positive
    'Absent': '#EF4444', // negative
    'Half Day': '#F59E0B', // warning
    'Load': '#6366F1', // indigo-500
    'Production': '#3B82F6',
    'Loading': '#6366F1',
    'Unloading': '#8B5CF6',
    'Loading & Unloading': '#D946EF',
    'Crane': '#F43F5E',
};

interface AttendanceCalendarViewProps {
    appState: AppStateHook;
    searchText: string;
    onSearchTextChange: (text: string) => void;
    statusFilter: AttendanceStatus | 'All';
    onStatusFilterChange: (status: AttendanceStatus | 'All') => void;
}

export const AttendanceCalendarView: React.FC<AttendanceCalendarViewProps> = ({ appState, searchText, onSearchTextChange, statusFilter, onStatusFilterChange }) => {
    const { state } = appState;
    
    const [theme] = useTheme();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
    
    const attendanceByDate = useMemo(() => {
        if (!state) return new Map();
        const map = new Map<string, { present: number; absent: number; halfDay: number; load: number; production: number; loading: number; unloading: number; lAndU: number; crane: number }>();
        const searchLower = searchText.toLowerCase();
        const filteredWorkers = state.workers.filter(w => (w.name || '').toLowerCase().includes(searchLower));
        const filteredWorkerIds = new Set(filteredWorkers.map(w => w.id));

        const recordsByDate = state.attendanceRecords.reduce((acc, record) => {
            if (filteredWorkerIds.has(record.workerId)) {
                (acc[record.date] = acc[record.date] || []).push(record);
            }
            return acc;
        }, {} as Record<string, AttendanceRecord[]>);

        for (const date in recordsByDate) {
            const recordsForDay = recordsByDate[date];
            const summary = { present: 0, absent: 0, halfDay: 0, load: 0, production: 0, loading: 0, unloading: 0, lAndU: 0, crane: 0 };
            recordsForDay.forEach(r => {
                if (r.status === 'Present') summary.present++;
                if (r.status === 'Half Day') summary.halfDay++;
                if (r.status === 'Load') summary.load++;
                if (r.status === 'Production') summary.production++;
                if (r.status === 'Loading') summary.loading++;
                if (r.status === 'Unloading') summary.unloading++;
                if (r.status === 'Loading & Unloading') summary.lAndU++;
                if (r.status === 'Crane') summary.crane++;
            });
            const dayAbsents = filteredWorkers.length - (summary.present + summary.halfDay + summary.load + summary.production + summary.loading + summary.unloading + summary.lAndU + summary.crane);
            summary.absent = dayAbsents > 0 ? dayAbsents : 0;
            map.set(date, summary);
        }
        return map;
    }, [state.attendanceRecords, state.workers, searchText]);
    
    const summaryData = useMemo(() => {
        const searchLower = searchText.toLowerCase();
        const filteredWorkers = state.workers.filter(w => (w.name || '').toLowerCase().includes(searchLower));
        const filteredWorkerIds = new Set(filteredWorkers.map(w => w.id));

        const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        let totalPresent = 0, totalAbsent = 0, totalHalfDay = 0, totalLoad = 0, totalProduction = 0, totalLoading = 0, totalUnloading = 0, totalLAndU = 0, totalCrane = 0, totalWorkingDaysInMonth = 0;

        for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) {
            if (d.getDay() !== 0) {
                totalWorkingDaysInMonth++;
                const dateStr = toYYYYMMDD(d);
                const recordsForDay = state.attendanceRecords.filter(r => r.date === dateStr && filteredWorkerIds.has(r.workerId));
                
                const present = recordsForDay.filter(r => r.status === 'Present').length;
                const halfDay = recordsForDay.filter(r => r.status === 'Half Day').length;
                const load = recordsForDay.filter(r => r.status === 'Load').length;
                const production = recordsForDay.filter(r => r.status === 'Production').length;
                const loading = recordsForDay.filter(r => r.status === 'Loading').length;
                const unloading = recordsForDay.filter(r => r.status === 'Unloading').length;
                const lAndU = recordsForDay.filter(r => r.status === 'Loading & Unloading').length;
                const crane = recordsForDay.filter(r => r.status === 'Crane').length;
                const absent = filteredWorkers.length - (present + halfDay + load + production + loading + unloading + lAndU + crane);

                totalPresent += present;
                totalHalfDay += halfDay;
                totalLoad += load;
                totalAbsent += absent;
                totalProduction += production;
                totalLoading += loading;
                totalUnloading += unloading;
                totalLAndU += lAndU;
                totalCrane += crane;
            }
        }
    
        const totalPossibleWorkDays = totalWorkingDaysInMonth * filteredWorkers.length;
        const avgAttendance = totalPossibleWorkDays > 0 ? ((totalPresent + 0.5 * totalHalfDay + totalLoad + totalProduction + totalLoading + totalUnloading + totalLAndU + totalCrane) / totalPossibleWorkDays) * 100 : 0;
        
        const pieData = [
            { name: 'Present', value: totalPresent },
            { name: 'Absent', value: totalAbsent },
            { name: 'Half Day', value: totalHalfDay },
            { name: 'Load', value: totalLoad },
            { name: 'Production', value: totalProduction },
            { name: 'Loading', value: totalLoading },
            { name: 'Unloading', value: totalUnloading },
            { name: 'Loading & Unloading', value: totalLAndU },
            { name: 'Crane', value: totalCrane },
        ].filter(d => d.value > 0);
    
        return { totalPresent, totalAbsent, totalHalfDay, totalLoad, totalProduction, totalLoading, totalUnloading, totalLAndU, totalCrane, avgAttendance, pieData };
    }, [currentDate, state.attendanceRecords, state.workers, searchText]);

    const calendarGrid = useMemo(() => {
        const grid: {key: string, isEmpty: boolean, date?: Date, isToday?: boolean}[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (viewMode === 'month') {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();
            const firstDayOfMonth = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            for (let i = 0; i < firstDayOfMonth; i++) grid.push({ key: `empty-start-${i}`, isEmpty: true });
            for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(year, month, day);
                grid.push({ key: date.toISOString(), isEmpty: false, date, isToday: date.getTime() === today.getTime() });
            }
        } else {
            const startOfWeek = new Date(currentDate);
            startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
            for (let i = 0; i < 7; i++) {
                const date = new Date(startOfWeek);
                date.setDate(startOfWeek.getDate() + i);
                grid.push({ key: date.toISOString(), isEmpty: false, date, isToday: date.getTime() === today.getTime() });
            }
        }
        return grid;
    }, [currentDate, viewMode]);

    const handleOpenModal = (date: Date) => {
        setSelectedDate(toYYYYMMDD(date));
        setIsModalOpen(true);
    };

    const handleDateChange = (offset: number) => {
        setCurrentDate(prev => {
            const newDate = new Date(prev);
            viewMode === 'month' ? newDate.setMonth(prev.getMonth() + offset) : newDate.setDate(prev.getDate() + offset * 7);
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

    const tooltipContentStyle = { 
        backgroundColor: theme === 'dark' ? 'rgba(30, 30, 30, 0.85)' : 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        borderColor: theme === 'dark' ? '#333333' : '#E5E7EB',
        color: theme === 'dark' ? '#ffffff' : '#0F172A', 
        borderRadius: '0.5rem',
    };
    
    const inputClasses = "block w-full px-3 py-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-dark-primary focus:border-transparent transition-all";
    const navButtonClasses = "p-2 rounded-lg bg-white dark:bg-dark-card hover:bg-primary/10 dark:hover:bg-dark-primary/20 border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary hover:text-primary dark:hover:text-dark-primary transition-all duration-200";
    const viewButtonClasses = (isActive: boolean) => `px-3 py-1.5 text-sm font-semibold rounded-md transition-colors duration-200 ${isActive ? 'bg-primary dark:bg-dark-primary text-white' : 'bg-gray-200 dark:bg-dark-border text-text-secondary dark:text-dark-text-secondary hover:bg-gray-300 dark:hover:bg-dark-border/80'}`;

    if (!state) return <Spinner />;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-9">
                <div className="bg-white dark:bg-dark-card/80 dark:backdrop-blur-lg rounded-xl border border-border dark:border-dark-border shadow-main p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-4">
                        <div className="flex items-center gap-2">
                            <button onClick={() => handleDateChange(-1)} className={navButtonClasses} aria-label="Previous Period">&lt;</button>
                            <button onClick={handleToday} className={`${navButtonClasses} font-semibold px-4`}>Today</button>
                            <button onClick={() => handleDateChange(1)} className={navButtonClasses} aria-label="Next Period">&gt;</button>
                        </div>
                        <h2 className="text-xl font-bold text-text-primary dark:text-dark-text-primary text-center">{headerTitle}</h2>
                        <div className="p-1 bg-gray-100 dark:bg-dark-content-area rounded-lg border border-border dark:border-dark-border flex">
                            <button onClick={() => setViewMode('month')} className={viewButtonClasses(viewMode === 'month')}>Month</button>
                            <button onClick={() => setViewMode('week')} className={viewButtonClasses(viewMode === 'week')}>Week</button>
                        </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 mb-4">
                        <input type="search" placeholder="Search by worker name..." value={searchText} onChange={e => onSearchTextChange(e.target.value)} className={`${inputClasses} max-w-xs`} />
                         <select value={statusFilter} onChange={e => onStatusFilterChange(e.target.value as any)} className={`${inputClasses} max-w-xs`}>
                            <option value="All">All Statuses</option>
                            {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>

                    <div className={`grid ${viewMode === 'month' ? 'grid-cols-7' : 'grid-cols-1 sm:grid-cols-7'}`}>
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
                            
                            const daySummary = attendanceByDate.get(toYYYYMMDD(cell.date));
                            const dots: React.ReactNode[] = [];
                            if (daySummary) {
                                if ((statusFilter === 'All' || statusFilter === 'Present') && daySummary.present > 0) dots.push(statusIcons['Present']);
                                if ((statusFilter === 'All' || statusFilter === 'Absent') && daySummary.absent > 0) dots.push(statusIcons['Absent']);
                                if ((statusFilter === 'All' || statusFilter === 'Half Day') && daySummary.halfDay > 0) dots.push(statusIcons['Half Day']);
                                if ((statusFilter === 'All' || statusFilter === 'Load') && daySummary.load > 0) dots.push(statusIcons['Load']);
                                if ((statusFilter === 'All' || statusFilter === 'Production') && daySummary.production > 0) dots.push(statusIcons['Production']);
                                if ((statusFilter === 'All' || statusFilter === 'Loading') && daySummary.loading > 0) dots.push(statusIcons['Loading']);
                                if ((statusFilter === 'All' || statusFilter === 'Unloading') && daySummary.unloading > 0) dots.push(statusIcons['Unloading']);
                                if ((statusFilter === 'All' || statusFilter === 'Loading & Unloading') && daySummary.lAndU > 0) dots.push(statusIcons['Loading & Unloading']);
                                if ((statusFilter === 'All' || statusFilter === 'Crane') && daySummary.crane > 0) dots.push(statusIcons['Crane']);
                            }

                            return (
                                <div key={cell.key} onClick={() => handleOpenModal(cell.date!)} 
                                    className={`relative group rounded-lg m-1 p-2 min-h-[90px] flex flex-col cursor-pointer transition-all duration-300 ease-out bg-gray-50 dark:bg-dark-content-area border border-border dark:border-dark-border hover:bg-primary/10 dark:hover:bg-dark-primary/10 hover:border-primary/50 dark:hover:border-dark-primary/50 hover:scale-105 hover:shadow-lg hover:z-10`}>
                                    
                                    <span className={`font-bold text-sm ${cell.isToday ? 'text-primary dark:text-dark-primary' : 'text-text-primary dark:text-dark-text-primary'}`}>
                                        <span className={`inline-block text-center rounded-full w-6 h-6 leading-6 ${cell.isToday ? 'bg-primary dark:bg-dark-primary text-white' : ''}`}>
                                            {cell.date.getDate()}
                                        </span>
                                    </span>
                                    
                                    <div className="mt-2 flex-1 flex flex-wrap gap-1 items-start content-start">
                                        {dots.map((dot, i) => <div key={i}>{dot}</div>)}
                                    </div>

                                    <button className="absolute bottom-2 right-2 w-6 h-6 rounded-full bg-primary/10 dark:bg-dark-primary/20 text-primary dark:text-dark-primary items-center justify-center font-bold text-lg opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex">+</button>
                                     <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max max-w-xs hidden group-hover:block bg-white dark:bg-dark-card text-text-primary dark:text-dark-text-primary text-xs p-2 rounded-lg shadow-xl z-20 border border-border dark:border-dark-border">
                                        <p className="font-bold">{formatDate(toYYYYMMDD(cell.date))}</p>
                                        <p>Present: {daySummary?.present || 0}</p>
                                        <p>Absent: {daySummary?.absent || 0}</p>
                                        <p>Half Day: {daySummary?.halfDay || 0}</p>
                                        <p>Production: {daySummary?.production || 0}</p>
                                        <p>Load/Delivery: {daySummary ? daySummary.load + daySummary.loading + daySummary.unloading + daySummary.lAndU + daySummary.crane : 0}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            <div className="lg:col-span-3 space-y-6">
                 <Card title="Monthly Summary">
                    <div className="space-y-3">
                        <div>
                            <p className="text-sm text-text-secondary dark:text-dark-text-secondary">Avg. Attendance</p>
                            <p className="text-3xl font-bold text-primary dark:text-dark-primary">{summaryData.avgAttendance.toFixed(1)}%</p>
                        </div>
                        <div className="text-sm space-y-1 pt-2 border-t dark:border-dark-border">
                            <div className="flex justify-between"><span>Present:</span><span className="font-semibold">{summaryData.totalPresent}</span></div>
                            <div className="flex justify-between"><span>Absent:</span><span className="font-semibold">{summaryData.totalAbsent}</span></div>
                            <div className="flex justify-between"><span>Half Day:</span><span className="font-semibold">{summaryData.totalHalfDay}</span></div>
                            <div className="flex justify-between"><span>Production:</span><span className="font-semibold">{summaryData.totalProduction}</span></div>
                            <div className="flex justify-between"><span>Delivery/Load:</span><span className="font-semibold">{summaryData.totalLoad + summaryData.totalLoading + summaryData.totalUnloading + summaryData.totalLAndU + summaryData.totalCrane}</span></div>
                        </div>
                    </div>
                </Card>
                 <Card title="Breakdown by Status">
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie chartValue={summaryData.pieData} data={summaryData.pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={80} paddingAngle={3} labelLine={false}>
                                {summaryData.pieData.map((entry) => <Cell key={entry.name} fill={CHART_COLORS[entry.name as AttendanceStatus]} />)}
                            </Pie>
                            <Tooltip formatter={(value) => `${value} days`} contentStyle={tooltipContentStyle}/>
                            <Legend wrapperStyle={{fontSize: "10px", color: theme === 'dark' ? '#b0b0b0' : '#6B7280' }}/>
                        </PieChart>
                    </ResponsiveContainer>
                </Card>
            </div>
            {isModalOpen && selectedDate && (
                <AttendanceDayModal 
                    isOpen={isModalOpen} 
                    onClose={() => setIsModalOpen(false)} 
                    appState={appState} 
                    date={selectedDate}
                />
            )}
        </div>
    );
};