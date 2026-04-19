
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Spinner } from './Spinner';
import { AppStateHook, Worker, AttendanceRecord, AttendanceStatus } from '../types';
import { toast } from '../utils/toast';
import { toYYYYMMDD, formatDate } from '../utils/formatters';
import { exportToCsv, exportToXlsx, exportAttendanceListToXlsx, exportAttendanceListToPdf } from '../utils/exporters';

// Add declaration for jspdf
declare var jspdf: any;

interface AttendanceExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    records: AttendanceRecord[];
}

type FormatType = 'pdf' | 'xlsx' | 'csv';

export const AttendanceExportModal: React.FC<AttendanceExportModalProps> = ({ isOpen, onClose, appState, records }) => {
    const { state } = appState;
    const [isExporting, setIsExporting] = useState(false);
    const workerMap = useMemo(() => new Map(state.workers.map(w => [w.id, w.name])), [state.workers]);
    
    const summary = useMemo(() => {
        const totalPresent = records.filter(r => r.status === 'Present').length;
        const totalAbsent = records.filter(r => r.status === 'Absent').length;
        const totalHalfDay = records.filter(r => r.status === 'Half Day').length;
        const totalLoad = records.filter(r => r.status === 'Load').length;
        return { totalPresent, totalAbsent, totalHalfDay, totalLoad, totalWorkers: records.length };
    }, [records]);


    const handleExport = async (format: FormatType) => {
        setIsExporting(true);
        toast('Generating your report...', 'info');

        await new Promise(resolve => setTimeout(resolve, 300));

        const fileName = `Attendance_Report_${toYYYYMMDD(new Date())}`;
        const currentProfile = state.settings.companyProfile;
        
        try {
            if (records.length === 0) {
                toast('No data to export for the current filters.', 'warning');
                setIsExporting(false);
                return;
            }

            const headers = ['Date', 'Worker Name', 'Status', 'Notes'];
            const data = records.map(r => [
                formatDate(r.date),
                workerMap.get(r.workerId) || 'Unknown',
                r.status,
                r.notes || ''
            ]);
            
            if (format === 'pdf') {
                exportAttendanceListToPdf(
                    'Attendance Report', 
                    headers, 
                    data, 
                    `${fileName}.pdf`, 
                    currentProfile,
                    summary
                );
            } else if (format === 'xlsx') {
                exportAttendanceListToXlsx(
                    'Attendance Report',
                    headers,
                    data,
                    `${fileName}.xlsx`,
                    summary
                );
            } else { // csv
                exportToCsv(`${fileName}.csv`, headers, data);
            }
            
            toast('Report exported successfully!', 'success');
        } catch (error) {
            console.error(error);
            toast('Export failed. See console for details.', 'error');
        } finally {
            setIsExporting(false);
            onClose();
        }
    };
    
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="fixed inset-0 bg-black/30 z-50 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        className="fixed top-0 right-0 h-full w-full max-w-md bg-content-area/80 dark:bg-dark-background/80 text-text-primary dark:text-dark-text-primary shadow-2xl z-50 flex flex-col overflow-hidden border-l border-border dark:border-dark-border backdrop-blur-xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="p-6 border-b border-border dark:border-dark-border">
                            <h2 className="text-xl font-bold font-display">Export Attendance</h2>
                            <p className="text-sm text-text-secondary dark:text-dark-text-secondary">Exporting {records.length} filtered records.</p>
                        </div>
                        <div className="flex-1 p-6 space-y-6 overflow-y-auto">
                            <div>
                                <label className="block text-sm font-semibold mb-2">Export Format</label>
                                <div className="space-y-3">
                                    <ExportOption onExport={handleExport} format="pdf" icon="📄" title="PDF" subtitle="Print-ready document" isExporting={isExporting} />
                                    <ExportOption onExport={handleExport} format="xlsx" icon="📊" title="Excel" subtitle="Editable spreadsheet" isExporting={isExporting} />
                                    <ExportOption onExport={handleExport} format="csv" icon="📋" title="CSV" subtitle="Plain text data" isExporting={isExporting} />
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

const ExportOption: React.FC<{onExport: (format: FormatType) => void, format: FormatType, icon: string, title: string, subtitle: string, isExporting: boolean}> = ({onExport, format, icon, title, subtitle, isExporting}) => (
    <button
        onClick={() => onExport(format)}
        disabled={isExporting}
        className="w-full flex items-center gap-4 p-4 rounded-lg border border-border dark:border-dark-border bg-white/50 dark:bg-dark-card/50 hover:bg-primary/10 dark:hover:bg-dark-primary/20 hover:border-primary/30 dark:hover:border-dark-primary/30 transition-colors"
    >
        <div className="text-3xl">{icon}</div>
        <div>
            <p className="font-semibold text-left">{title}</p>
            <p className="text-xs text-text-secondary dark:text-dark-text-secondary text-left">{subtitle}</p>
        </div>
        {isExporting && <Spinner className="ml-auto h-5 w-5 text-primary"/>}
    </button>
);
