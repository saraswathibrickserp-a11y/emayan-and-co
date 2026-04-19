import React, { useMemo } from 'react';
import { Modal } from './Modal';
import { AppStateHook, AttendanceRecord, Sale, ProductionRun } from '../types';
import { formatDate, formatCurrency, formatNumber } from '../utils/formatters';

interface AttendanceDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    record: AttendanceRecord;
    appState: AppStateHook;
}

export const AttendanceDetailModal: React.FC<AttendanceDetailModalProps> = ({ isOpen, onClose, record, appState }) => {
    const { state } = appState;

    const worker = useMemo(() => 
        state.workers.find(w => w.id === record.workerId),
    [state.workers, record.workerId]);

    const linkedData = useMemo(() => {
        if (!record.sourceRefId) return null;
        
        if (record.source === 'Sales') {
            return state.sales.find(s => s.id === record.sourceRefId);
        }
        if (record.source === 'Production') {
            return state.productionRuns.find(p => p.id === record.sourceRefId);
        }
        return null;
    }, [record, state.sales, state.productionRuns]);

    const statusColors: Record<string, string> = {
        'Present': 'bg-positive/10 text-positive',
        'Absent': 'bg-negative/10 text-negative',
        'Half Day': 'bg-warning/10 text-warning',
        'Load': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
    };

    const sourceBadgeColors: Record<string, string> = {
        'Sales': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
        'Production': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
        'Manual': 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Attendance Detail"
            size="md"
            footer={<button onClick={onClose} className="bg-primary text-white font-bold py-2 px-6 rounded-lg shadow-md hover:bg-primary-hover transition-all">Close</button>}
        >
            <div className="space-y-6">
                {/* Worker Header */}
                <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-dark-content-area rounded-2xl border border-border dark:border-dark-border">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-bold">
                        {worker?.name.charAt(0)}
                    </div>
                    <div>
                        <h3 className="font-bold text-lg text-text-primary dark:text-dark-text-primary">{worker?.name}</h3>
                        <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase font-black tracking-widest">{worker?.designation || 'General Labour'}</p>
                    </div>
                </div>

                {/* Main Stats */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 border border-border dark:border-dark-border rounded-xl">
                        <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest mb-1">Date</p>
                        <p className="font-bold">{formatDate(record.date)}</p>
                    </div>
                    <div className="p-3 border border-border dark:border-dark-border rounded-xl">
                        <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest mb-1">Status</p>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColors[record.status] || 'bg-gray-100'}`}>
                            {record.status}
                        </span>
                    </div>
                </div>

                {/* Source Context */}
                <div className="p-5 bg-primary/5 dark:bg-dark-primary/5 border border-primary/10 dark:border-dark-primary/10 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-text-primary dark:text-dark-text-primary uppercase tracking-[0.2em]">Activity Source</h4>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${sourceBadgeColors[record.source] || ''}`}>
                            {record.source}
                        </span>
                    </div>

                    {record.source === 'Sales' && linkedData && (
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Bill Number:</span>
                                <span className="font-mono font-bold">{(linkedData as Sale).billNo}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Customer:</span>
                                <span className="font-bold">{(linkedData as Sale).particulars}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Bricks Sold:</span>
                                <span className="font-bold">{formatNumber((linkedData as Sale).bricksSold || 0, 0)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Role on Sale:</span>
                                <span className="font-bold text-primary">{(linkedData as Sale).driverId === record.workerId ? 'Driver' : 'Labour/Loader'}</span>
                            </div>
                        </div>
                    )}

                    {record.source === 'Production' && linkedData && (
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Batch Ref:</span>
                                <span className="font-mono font-bold">#{(linkedData as ProductionRun).id.slice(-8).toUpperCase()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Bricks Produced:</span>
                                <span className="font-bold font-mono text-primary">{formatNumber((linkedData as ProductionRun).bricksProduced, 0)}</span>
                            </div>
                        </div>
                    )}

                    {record.source === 'Manual' && (
                        <p className="text-sm text-text-secondary italic">This record was entered manually by an administrator.</p>
                    )}

                    {!linkedData && record.source !== 'Manual' && (
                        <p className="text-xs text-negative dark:text-dark-negative font-bold italic">Note: The original transaction for this record has been deleted.</p>
                    )}
                </div>

                {/* Notes & OT - Fixed logic to prevent random '0' from rendering */}
                {Boolean(record.notes || (record.otHours && record.otHours > 0)) && (
                    <div className="space-y-3">
                        <h4 className="text-xs font-black text-text-secondary uppercase tracking-widest">Additional Info</h4>
                        {record.otHours !== undefined && record.otHours > 0 && (
                            <div className="flex justify-between text-sm p-2 bg-yellow-50 dark:bg-yellow-900/10 rounded-lg">
                                <span>Overtime Hours:</span>
                                <span className="font-bold text-warning">{record.otHours} hrs</span>
                            </div>
                        )}
                        {record.notes && (
                            <div className="p-3 bg-gray-50 dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl">
                                <p className="text-xs text-text-secondary mb-1">Remarks:</p>
                                <p className="text-sm text-text-primary dark:text-dark-text-primary italic">"{record.notes}"</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
};