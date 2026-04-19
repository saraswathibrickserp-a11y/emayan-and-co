import React, { useState, useMemo } from 'react';
import { AppStateHook, AttendanceRecord, AttendanceStatus, ATTENDANCE_STATUSES, Worker } from '../types'; 
import { getTodayDateString, getDateStringDaysAgo, toYYYYMMDD, formatDate } from '../utils/formatters';
import { AttendanceListView } from '../components/AttendanceListView';
import { AttendanceCalendarView } from '../components/AttendanceCalendarView';
import { ManageWorkersModal } from '../components/ManageWorkersModal';
import { SingleAttendanceModal } from '../components/SingleAttendanceModal';
import { AttendanceDetailModal } from '../components/AttendanceDetailModal';
import { toast } from '../utils/toast';
import { exportToCsv, exportAttendanceListToXlsx, exportAttendanceListToPdf } from '../utils/exporters';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { WorkerSalaryPaymentModal } from '../components/WorkerSalaryPaymentModal';
import { motion, AnimatePresence } from 'framer-motion';
import { Spinner } from '../components/Spinner';

// Icons
const WorkerIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>;
const PresentIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>;
const AbsentIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
const HalfDayIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2v10"/></svg>;

const SummaryCard: React.FC<{ title: string; value: number; icon: React.ReactNode; colorClass: string; glowClass: string; }> = ({ title, value, icon, colorClass, glowClass }) => {
    return (
        <div className={`relative p-3 sm:p-4 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border shadow-main overflow-hidden transition-all duration-300 hover:shadow-lg ${glowClass}`}>
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-[10px] sm:text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">{title}</h3>
                    <p className="text-xl sm:text-3xl font-bold font-mono mt-1 text-text-primary dark:text-dark-text-primary">{value}</p>
                </div>
                <div className={`p-1.5 sm:p-2 rounded-full ${colorClass}/10 text-base sm:text-lg ${colorClass}`}>
                    {icon}
                </div>
            </div>
        </div>
    );
};

export const Attendance: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const [view, setView] = useState<'list' | 'calendar'>('calendar');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'All'>('All');

    const [startDate, setStartDate] = useState(getDateStringDaysAgo(30));
    const [endDate, setEndDate] = useState(getTodayDateString());
    const [sort, setSort] = useState<{ key: string, order: 'asc' | 'desc' }>({ key: 'date', order: 'desc' });
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isConfirmBulkDeleteOpen, setIsConfirmBulkDeleteOpen] = useState(false);
    const [isManageWorkersModalOpen, setIsManageWorkersModalOpen] = useState(false);
    const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
    const [selectedDetailRecord, setSelectedDetailRecord] = useState<AttendanceRecord | null>(null);
    const [isPaySalaryModalOpen, setIsPaySalaryModalOpen] = useState(false);
    const [workerToPaySalary, setWorkerToPaySalary] = useState<Worker | null>(null);

    const filteredRecords = useMemo(() => {
        if (!appState.state) return [];
        let records = appState.state.attendanceRecords;
        const workerMap = new Map<string, Worker>(appState.state.workers.map(w => [w.id, w]));

        return records.filter(r => {
            const worker = workerMap.get(r.workerId);
            const nameMatch = !searchTerm || (worker?.name.toLowerCase().includes(searchTerm.toLowerCase()));
            const statusMatch = statusFilter === 'All' || r.status === statusFilter;
            const dateMatch = (!startDate || r.date >= startDate) && (!endDate || r.date <= endDate);
            return nameMatch && statusMatch && dateMatch;
        }).sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'date':
                    valA = new Date(a.date).getTime();
                    valB = new Date(b.date).getTime();
                    break;
                case 'worker':
                    valA = workerMap.get(a.workerId)?.name || '';
                    valB = workerMap.get(b.workerId)?.name || '';
                    return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                case 'status':
                    valA = a.status;
                    valB = b.status;
                    return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                default:
                    return 0;
            }
            return sort.order === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
        });
    }, [appState.state.attendanceRecords, appState.state.workers, searchTerm, statusFilter, startDate, endDate, sort]);

    const summaryData = useMemo(() => {
        const totalPresent = filteredRecords.filter(r => r.status === 'Present').length;
        const totalAbsent = filteredRecords.filter(r => r.status === 'Absent').length;
        const totalHalfDay = filteredRecords.filter(r => r.status === 'Half Day').length;
        const totalLoad = filteredRecords.filter(r => r.status === 'Load').length;
        return { totalPresent, totalAbsent, totalHalfDay, totalLoad };
    }, [filteredRecords]);

    const tabs = [
        { id: 'list', label: 'List View' },
        { id: 'calendar', label: 'Calendar View' },
    ];

    if (!appState.state) return <Spinner />;

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-display font-bold text-text-primary dark:text-dark-text-primary">Worker Attendance</h1>
                    <p className="text-text-secondary dark:text-dark-text-secondary text-sm">Track daily attendance and labor presence.</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <button onClick={() => setIsManageWorkersModalOpen(true)} className="flex-1 md:flex-none px-4 py-2 bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-dark-border transition-all">
                        Manage Workers
                    </button>
                    <button onClick={() => setIsRecordModalOpen(true)} className="flex-1 md:flex-none px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold shadow-md hover:bg-primary-hover transition-all">
                        + Add Record
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <SummaryCard title="Total Workers" value={appState.state.workers.length} icon={<WorkerIcon />} colorClass="text-primary dark:text-dark-primary" glowClass="hover:shadow-glow-primary/20" />
                <SummaryCard title="Present Today" value={summaryData.totalPresent} icon={<PresentIcon />} colorClass="text-positive dark:text-dark-positive" glowClass="hover:shadow-glow-positive/20" />
                <SummaryCard title="Absent Today" value={summaryData.totalAbsent} icon={<AbsentIcon />} colorClass="text-negative dark:text-dark-negative" glowClass="hover:shadow-glow-negative/20" />
                <SummaryCard title="Half-Day / Load" value={summaryData.totalHalfDay + summaryData.totalLoad} icon={<HalfDayIcon />} colorClass="text-warning dark:text-dark-warning" glowClass="hover:shadow-glow-warning/20" />
            </div>

            <div className="flex justify-center md:justify-start">
                 <div className="relative p-1 bg-gray-100 dark:bg-dark-content-area rounded-xl border border-border dark:border-dark-border flex space-x-1">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setView(tab.id as any)}
                            className={`relative px-6 py-2 text-sm font-bold rounded-lg transition-all ${
                                view === tab.id ? 'text-white' : 'text-text-secondary dark:text-dark-text-secondary hover:text-text-primary'
                            }`}
                        >
                            {view === tab.id && (
                                <motion.div
                                    layoutId="attendance-view-pill"
                                    className="absolute inset-0 bg-primary dark:bg-dark-primary rounded-lg shadow-md"
                                    transition={{ type: "spring", bounce: 0.1, duration: 0.35 }}
                                />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>
            
            <AnimatePresence mode="wait">
                <motion.div
                    key={view}
                    initial={{ opacity: 0, scale: 0.99 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.99 }}
                    transition={{ duration: 0.15 }}
                >
                    {view === 'list' ? (
                        <AttendanceListView 
                            appState={appState} records={filteredRecords} searchTerm={searchTerm} onSearchTermChange={setSearchTerm}
                            statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} startDate={startDate} onStartDateChange={setStartDate}
                            endDate={endDate} onEndDateChange={setEndDate} sort={sort} onSort={(key) => setSort(prev => ({key, order: prev.key === key && prev.order === 'desc' ? 'asc' : 'desc'}))}
                            onAddNew={() => setIsRecordModalOpen(true)} onEdit={(r) => { setEditingRecord(r); setIsRecordModalOpen(true); }}
                            onViewDetail={(r) => { setSelectedDetailRecord(r); setIsDetailModalOpen(true); }}
                            selectedIds={selectedIds} onSelectOne={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])}
                            onSelectAllOnPage={(e) => setSelectedIds(e.target.checked ? filteredRecords.map(r => r.id) : [])}
                            isIndeterminate={selectedIds.length > 0 && selectedIds.length < filteredRecords.length}
                            isHeaderChecked={filteredRecords.length > 0 && selectedIds.length === filteredRecords.length}
                            isAllSelected={isAllSelected} totalCount={filteredRecords.length}
                            onClearSelection={() => setSelectedIds([])} onSelectAllAcrossPages={() => { setSelectedIds(filteredRecords.map(r => r.id)); setIsAllSelected(true); }}
                            isProcessing={isProcessing} onBulkDelete={() => setIsConfirmBulkDeleteOpen(true)}
                            onBulkExport={(f, s) => toast('Export starting...', 'info')}
                        />
                    ) : (
                        <AttendanceCalendarView 
                            appState={appState} searchText={searchTerm} onSearchTextChange={setSearchTerm}
                            statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
                        />
                    )}
                </motion.div>
            </AnimatePresence>

            {isManageWorkersModalOpen && <ManageWorkersModal isOpen={isManageWorkersModalOpen} onClose={() => setIsManageWorkersModalOpen(false)} appState={appState} />}
            {isRecordModalOpen && <SingleAttendanceModal isOpen={isRecordModalOpen} onClose={() => { setIsRecordModalOpen(false); setEditingRecord(null); }} appState={appState} recordToEdit={editingRecord} />}
            {isDetailModalOpen && selectedDetailRecord && <AttendanceDetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} appState={appState} record={selectedDetailRecord} />}
            {isConfirmBulkDeleteOpen && <ConfirmationModal isOpen={isConfirmBulkDeleteOpen} onClose={() => setIsConfirmBulkDeleteOpen(false)} onConfirm={() => { appState.deleteAttendanceRecords(selectedIds); setSelectedIds([]); setIsConfirmBulkDeleteOpen(false); }} title="Confirm Bulk Delete" variant="destructive" />}
        </div>
    );
};