import React, { useState, useMemo } from 'react';
import { AppStateHook, AttendanceStatus, AttendanceRecord, Sale, ProductionRun } from '../types';
import { formatDate, formatNumber } from '../utils/formatters';
import { useDebounce } from '../hooks/useDebounce';
import { Modal } from './Modal';
import { AttendanceDetailModal } from './AttendanceDetailModal';

const statusConfig: Record<AttendanceStatus, { label: string; color: string; darkColor: string }> = {
    'Present': { label: 'Present', color: 'bg-positive/20 text-positive', darkColor: 'dark:bg-dark-positive/20 dark:text-dark-positive' },
    'Absent': { label: 'Absent', color: 'bg-negative/20 text-negative', darkColor: 'dark:bg-dark-negative/20 dark:text-dark-negative' },
    'Half Day': { label: 'Half Day', color: 'bg-warning/20 text-warning', darkColor: 'dark:bg-dark-warning/20 dark:text-dark-warning' },
    'Load': { label: 'Load', color: 'bg-indigo-500/20 text-indigo-500', darkColor: 'dark:bg-indigo-500/20 dark:text-indigo-400' },
    'Production': { label: 'Production', color: 'bg-blue-500/20 text-blue-600', darkColor: 'dark:bg-blue-500/20 dark:text-blue-400' },
    'Loading': { label: 'Loading', color: 'bg-indigo-500/20 text-indigo-500', darkColor: 'dark:bg-indigo-500/20 dark:text-indigo-400' },
    'Unloading': { label: 'Unloading', color: 'bg-violet-500/20 text-violet-600', darkColor: 'dark:bg-violet-500/20 dark:text-violet-400' },
    'Loading & Unloading': { label: 'L & U', color: 'bg-fuchsia-500/20 text-fuchsia-600', darkColor: 'dark:bg-fuchsia-500/20 dark:text-fuchsia-400' },
    'Crane': { label: 'Crane', color: 'bg-rose-500/20 text-rose-600', darkColor: 'dark:bg-rose-500/20 dark:text-rose-400' },
};

interface AttendanceDayModalProps {
    isOpen: boolean;
    onClose: () => void;
    date: string;
    appState: AppStateHook;
}

export const AttendanceDayModal: React.FC<AttendanceDayModalProps> = ({ isOpen, onClose, date, appState }) => {
    const { state } = appState;
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDetailRecord, setSelectedDetailRecord] = useState<AttendanceRecord | null>(null);
    const debouncedSearchTerm = useDebounce(searchTerm, 200);

    const filteredWorkers = useMemo(() => {
        const searchLower = debouncedSearchTerm.toLowerCase();
        return state.workers.filter(w => 
            (w.name || '').toLowerCase().includes(searchLower) ||
            (w.designation && w.designation.toLowerCase().includes(searchLower))
        ).sort((a, b) => a.name.localeCompare(b.name));
    }, [state.workers, debouncedSearchTerm]);

    const dailyRecords = useMemo(() => {
        const recordsMap = new Map<string, AttendanceRecord>();
        state.attendanceRecords.forEach(r => {
            if (r.date === date) {
                recordsMap.set(r.workerId, r);
            }
        });
        return recordsMap;
    }, [state.attendanceRecords, date]);

    const getDetailedActivity = (record: AttendanceRecord, workerId: string) => {
        if (!record) return <span className="text-xs text-text-secondary italic">No activity recorded</span>;
        
        if (record.source === 'Sales' && record.sourceRefId) {
            const sale = state.sales.find(s => s.id === record.sourceRefId);
            if (!sale) return <span className="text-xs text-text-secondary italic">Activity context removed</span>;
            
            const isDriver = sale.driverId === workerId;
            const bricks = sale.bricksSold ? `${formatNumber(sale.bricksSold, 0)} bricks` : 'items';
            
            return (
                <div className="flex flex-col">
                    <span className="text-sm font-bold text-text-primary dark:text-dark-text-primary">
                        {isDriver ? 'Driving Delivery' : `Loading ${bricks}`}
                    </span>
                    <span className="text-xs text-text-secondary">
                        For <span className="font-semibold text-primary">{sale.particulars}</span> (Bill: {sale.billNo})
                    </span>
                </div>
            );
        }

        if (record.source === 'Production' && record.sourceRefId) {
            const run = state.productionRuns.find(p => p.id === record.sourceRefId);
            if (!run) return <span className="text-xs text-text-secondary italic">Production context removed</span>;
            
            return (
                <div className="flex flex-col">
                    <span className="text-sm font-bold text-text-primary dark:text-dark-text-primary">
                        Production Cycle
                    </span>
                    <span className="text-xs text-text-secondary">
                        Produced <span className="font-semibold text-blue-500">{formatNumber(run.bricksProduced, 0)} bricks</span> (Ref: #{run.id.slice(-6).toUpperCase()})
                    </span>
                </div>
            );
        }

        return (
            <div className="flex flex-col">
                <span className="text-sm font-bold text-text-primary dark:text-dark-text-primary">{record.source} Entry</span>
                {record.notes && <span className="text-xs text-text-secondary italic truncate max-w-[200px]">"{record.notes}"</span>}
            </div>
        );
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:text-dark-text-primary";

    return (
        <>
            <Modal 
                isOpen={isOpen} 
                onClose={onClose} 
                title={`Daily Work Summary: ${formatDate(date)}`} 
                size="6xl"
                footer={<button onClick={onClose} className="bg-primary text-white font-semibold py-2 px-6 rounded-lg shadow-md hover:bg-primary-hover transition-colors">Close</button>}
            >
                <div className="space-y-6">
                    {/* Search & Filter Header */}
                    <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div className="relative w-full max-w-md">
                            <input 
                                type="search" 
                                placeholder="Search workers by name or role..." 
                                value={searchTerm} 
                                onChange={e => setSearchTerm(e.target.value)} 
                                className={inputClasses} 
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-text-secondary">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            </div>
                        </div>
                        
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                                <span className="text-[10px] font-bold text-text-secondary uppercase">Delivery</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                                <span className="text-[10px] font-bold text-text-secondary uppercase">Production</span>
                            </div>
                        </div>
                    </div>
                    
                    <div className="max-h-[60vh] overflow-y-auto pr-2 -mr-4 custom-scrollbar">
                        <table className="w-full text-left">
                            <thead className="sticky top-0 bg-white/95 dark:bg-dark-content-area/95 backdrop-blur-sm z-10">
                                <tr className="text-[10px] font-black text-text-secondary dark:text-dark-text-secondary uppercase tracking-[0.2em] border-b border-border dark:border-dark-border">
                                    <th className="p-3">Worker Details</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">What they did</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border dark:divide-dark-border">
                                {filteredWorkers.length > 0 ? filteredWorkers.map(worker => {
                                    const record = dailyRecords.get(worker.id);
                                    const status: AttendanceStatus = record?.status || 'Absent';
                                    const config = statusConfig[status];
                                    
                                    return (
                                    <tr 
                                        key={worker.id} 
                                        onClick={() => record && setSelectedDetailRecord(record)}
                                        className={`transition-all duration-200 group ${record ? 'cursor-pointer hover:bg-primary/5 dark:hover:bg-dark-primary/5' : 'opacity-60'}`}
                                    >
                                        <td className="p-3">
                                            <div className="font-bold text-text-primary dark:text-dark-text-primary group-hover:text-primary transition-colors">{worker.name}</div>
                                            {worker.designation && <div className="text-[10px] text-text-secondary uppercase font-bold tracking-tight">{worker.designation}</div>}
                                        </td>
                                        <td className="p-3">
                                            <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full inline-block ${config.color} ${config.darkColor}`}>
                                                {config.label}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            {getSourceLabel(record, worker.id)}
                                        </td>
                                        <td className="p-3 text-right">
                                            {record && (
                                                <button className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline opacity-0 group-hover:opacity-100 transition-opacity">
                                                    View Details →
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                )}) : (
                                    <tr>
                                        <td colSpan={4} className="p-12 text-center text-text-secondary opacity-50 italic">
                                            No workers found matching your search.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Modal>

            {/* Nested Drill-down Modal */}
            {selectedDetailRecord && (
                <AttendanceDetailModal
                    isOpen={!!selectedDetailRecord}
                    onClose={() => setSelectedDetailRecord(null)}
                    record={selectedDetailRecord}
                    appState={appState}
                />
            )}
        </>
    );

    // Helper for table cell "What they did"
    function getSourceLabel(record: AttendanceRecord | undefined, workerId: string) {
        if (!record) return <span className="text-xs text-text-secondary italic">No work recorded</span>;
        
        if (record.source === 'Sales' && record.sourceRefId) {
            const sale = state.sales.find(s => s.id === record.sourceRefId);
            const isDriver = sale?.driverId === workerId;
            return (
                <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${isDriver ? 'bg-indigo-500' : 'bg-emerald-500'} shadow-[0_0_8px] ${isDriver ? 'shadow-indigo-500/50' : 'shadow-emerald-500/50'}`}></div>
                    <div className="flex flex-col">
                        <span className="text-xs font-bold dark:text-dark-text-primary">
                            {isDriver ? 'Driver' : 'Labour'}: {sale?.particulars || 'Client'}
                        </span>
                        <span className="text-[9px] text-text-secondary font-mono uppercase tracking-tighter">Bill: {sale?.billNo || 'N/A'}</span>
                    </div>
                </div>
            );
        }

        if (record.source === 'Production' && record.sourceRefId) {
            const run = state.productionRuns.find(p => p.id === record.sourceRefId);
            return (
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px] shadow-blue-500/50"></div>
                    <div className="flex flex-col">
                        <span className="text-xs font-bold dark:text-dark-text-primary">Production Cycle</span>
                        <span className="text-[9px] text-text-secondary font-mono uppercase tracking-tighter">{run ? `${formatNumber(run.bricksProduced, 0)} Bricks` : 'Ref Removed'}</span>
                    </div>
                </div>
            );
        }

        return (
            <div className="flex flex-col opacity-60">
                <span className="text-xs font-medium text-text-primary dark:text-dark-text-primary">{record.source}</span>
                {record.notes && <span className="text-[9px] text-text-secondary italic truncate max-w-[150px]">{record.notes}</span>}
            </div>
        );
    }
};