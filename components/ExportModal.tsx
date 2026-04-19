import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateCompanyHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { Spinner } from './Spinner';
import { INITIAL_COMPANY_PROFILE } from '../constants';
import { CompanyProfile } from '../types';

interface ExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    getData: () => (string | number)[][];
    headers: string[];
    fileNamePrefix: string;
    reportTitle: string;
    filters?: Record<string, string | number>;
    companyProfile?: CompanyProfile;
}

const ExportOption: React.FC<{ title: string, format: 'xlsx' | 'csv' | 'pdf', icon: string, onExport: (format: 'xlsx' | 'csv' | 'pdf') => void, isExporting: boolean }> = ({ title, format, icon, onExport, isExporting }) => (
    <motion.button
        whileHover={{ scale: 1.05, y: -5 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => onExport(format)}
        disabled={isExporting}
        className="w-full text-center p-6 bg-white/50 dark:bg-black/20 backdrop-blur-sm border border-border dark:border-dark-border/50 rounded-xl shadow-lg hover:shadow-primary/20 dark:hover:shadow-dark-primary/20 hover:border-primary dark:hover:border-dark-primary transition-all group"
    >
        <div className="text-5xl mb-3 transition-transform duration-300 group-hover:scale-110">{icon}</div>
        <p className="font-semibold text-text-primary dark:text-dark-text-primary">{title}</p>
        <p className="text-xs text-text-secondary dark:text-dark-text-secondary">.{format}</p>
    </motion.button>
);

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, getData, headers, fileNamePrefix, reportTitle, filters, companyProfile }) => {
    const [isExporting, setIsExporting] = useState<string | null>(null);
    const currentProfile = companyProfile || INITIAL_COMPANY_PROFILE;

    const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
        setIsExporting(format);
        const data = getData();

        if(data.length === 0) {
            toast('No data to export.', 'warning');
            setIsExporting(null);
            onClose();
            return;
        }

        const date = new Date().toISOString().split('T')[0];
        const safePrefix = fileNamePrefix.replace(/ /g, '_');
        const fileName = `${safePrefix}_${date}.${format}`;
        
        const headerInfo = generateCompanyHeader(reportTitle, currentProfile, filters);
        
        try {
            await new Promise(resolve => setTimeout(resolve, 300));

            if (format === 'csv') exportToCsv(fileName, headers, data, headerInfo.csv);
            else if (format === 'xlsx') exportToXlsx(reportTitle, headers, data, fileName, headerInfo.excel);
            else if (format === 'pdf') exportToPdf(reportTitle, headers, data, fileName, currentProfile, headerInfo.pdf);
            
            toast(`${reportTitle} exported as ${format.toUpperCase()} successfully.`, 'success');
        } catch (error) {
            console.error("Export failed:", error);
            const message = error instanceof Error ? error.message : "Please try again.";
            toast(`Export failed: ${message}`, 'error');
        } finally {
            setIsExporting(null);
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
                    className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-md"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 30, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 30, scale: 0.95 }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        className="relative bg-white/80 dark:bg-dark-card/80 dark:backdrop-blur-2xl w-full max-w-2xl rounded-2xl shadow-2xl border border-border dark:border-dark-border flex flex-col p-8"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold font-display text-text-primary dark:text-dark-text-primary">Export {reportTitle}</h2>
                            <p className="text-text-secondary dark:text-dark-text-secondary">Select a format to download your data.</p>
                        </div>

                        {isExporting ? (
                             <div className="flex flex-col items-center justify-center h-48">
                                <Spinner className="h-12 w-12 text-primary dark:text-dark-primary" />
                                <p className="mt-4 text-text-secondary dark:text-dark-text-secondary">Generating your .{isExporting} file...</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                <ExportOption title="Excel" format="xlsx" icon="📊" onExport={handleExport} isExporting={!!isExporting} />
                                <ExportOption title="CSV" format="csv" icon="📄" onExport={handleExport} isExporting={!!isExporting} />
                                <ExportOption title="PDF" format="pdf" icon="🧾" onExport={handleExport} isExporting={!!isExporting} />
                            </div>
                        )}

                        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full text-text-secondary dark:text-dark-text-secondary hover:bg-gray-500/10 transition-colors" aria-label="Close modal">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
