import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { toast } from '../utils/toast';
import { Spinner } from './Spinner';
import { useClickOutside } from '../hooks/useClickOutside';
import { CompanyProfile } from '../types';
import { INITIAL_COMPANY_PROFILE } from '../constants';

interface ExportButtonProps {
    data: (string | number)[][];
    headers: string[];
    fileNamePrefix: string;
    totalsRow?: (string | number)[];
    reportTitle?: string;
    companyProfile?: CompanyProfile;
}

const DownloadIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
);

export const ExportButton: React.FC<ExportButtonProps> = ({ data, headers, fileNamePrefix, totalsRow, reportTitle, companyProfile }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isExporting, setIsExporting] = useState<string | null>(null);
    
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
    const [originClass, setOriginClass] = useState('origin-top-right');
    const [animationProps, setAnimationProps] = useState({ y: -10 });

    const currentProfile = companyProfile || INITIAL_COMPANY_PROFILE;

    useClickOutside(menuRef, (event) => {
        if (buttonRef.current && buttonRef.current.contains(event.target as Node)) {
            return;
        }
        setIsOpen(false);
    });

    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsOpen(false);
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, []);

    useLayoutEffect(() => {
        if (isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            const menuHeight = 130; // Approx height for 3 items

            const style: React.CSSProperties = {
                position: 'fixed',
                zIndex: 50,
                right: `${window.innerWidth - rect.right}px`,
            };

            if (rect.bottom + menuHeight > windowHeight && rect.top > menuHeight) {
                style.bottom = `${windowHeight - rect.top}px`;
                setOriginClass('origin-bottom-right');
                setAnimationProps({ y: 10 });
            } else {
                style.top = `${rect.bottom + 4}px`;
                setOriginClass('origin-top-right');
                setAnimationProps({ y: -10 });
            }
            setMenuStyle(style);
        }
    }, [isOpen]);

    const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
        setIsOpen(false);
        setIsExporting(format);
        const date = new Date().toISOString().split('T')[0];
        const safePrefix = fileNamePrefix.replace(/ /g, '_');
        const fileName = `${safePrefix}_${date}.${format === 'xlsx' ? 'xlsx' : format}`;
        
        const exportData = totalsRow ? [...data, totalsRow] : data;

        try {
            await new Promise(resolve => setTimeout(resolve, 300));
            if (exportData.length === 0) {
                 toast('No data to export.', 'info');
                 return;
            }
            if (format === 'csv') exportToCsv(fileName, headers, exportData);
            else if (format === 'xlsx') exportToXlsx(reportTitle || fileNamePrefix, headers, exportData, fileName);
            else if (format === 'pdf') exportToPdf(reportTitle || fileNamePrefix, headers, exportData, fileName, currentProfile, []);
            toast(`✅ Export successful: ${fileName}`, 'success');
        } catch (error) {
            console.error("Export failed:", error);
            const message = error instanceof Error ? error.message : "Please try again.";
            toast(`Export failed: ${message}`, 'error');
        } finally {
            setIsExporting(null);
        }
    };

    const buttonClasses = "border border-primary dark:border-dark-primary text-primary dark:text-dark-primary bg-transparent font-semibold py-2 px-4 rounded-lg hover:bg-primary dark:hover:bg-dark-primary hover:text-white dark:hover:text-white hover:shadow-glow-primary dark:hover:shadow-glow-primary-dark transition-all duration-300 text-sm flex items-center justify-center min-w-[100px]";
    
    const menuContent = (
        <AnimatePresence>
            {isOpen && createPortal(
                <motion.div
                    ref={menuRef}
                    initial={{ opacity: 0, scale: 0.95, y: animationProps.y }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: animationProps.y }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    style={menuStyle}
                    className={`w-48 bg-white dark:bg-dark-card rounded-lg shadow-2xl border border-border dark:border-dark-border z-50 py-1 ${originClass}`}
                    role="menu"
                >
                    <button onClick={() => handleExport('xlsx')} className="w-full text-left px-4 py-2 text-sm text-text-primary dark:text-dark-text-primary hover:bg-gray-100 dark:hover:bg-dark-border" role="menuitem">
                        Export as Excel (XLSX)
                    </button>
                    <button onClick={() => handleExport('pdf')} className="w-full text-left px-4 py-2 text-sm text-text-primary dark:text-dark-text-primary hover:bg-gray-100 dark:hover:bg-dark-border" role="menuitem">
                        Export as PDF
                    </button>
                     <button onClick={() => handleExport('csv')} className="w-full text-left px-4 py-2 text-sm text-text-primary dark:text-dark-text-primary hover:bg-gray-100 dark:hover:bg-dark-border" role="menuitem">
                        Export as CSV
                    </button>
                </motion.div>,
                document.body
            )}
        </AnimatePresence>
    );

    return (
        <>
            <button ref={buttonRef} onClick={() => setIsOpen(!isOpen)} className={buttonClasses} disabled={!!isExporting} aria-haspopup="true" aria-expanded={isOpen}>
                {isExporting ? <Spinner className="h-4 w-4 text-primary dark:text-dark-primary" /> : <DownloadIcon />}
                <span className="ml-2">{isExporting ? `Exporting...` : 'Export'}</span>
            </button>
            {menuContent}
        </>
    );
};
