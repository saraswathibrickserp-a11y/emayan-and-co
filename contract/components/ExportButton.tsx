import React, { useState } from 'react';
import { GovExportModal, type ExportColumn } from './GovExportModal';
import { Project } from '../types';

export type { ExportColumn };

export interface ExportButtonProps<T> {
    allData: T[];
    selectedIds?: string[];
    dataIdKey: keyof T;
    columns: ExportColumn<T>[];
    fileNamePrefix: string;
    reportTitle: string;
    project?: Project;
    filters?: Record<string, string | number>;
}

const ExportIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>
    </svg>
);

export function ExportButton<T>(props: ExportButtonProps<T>) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <button
                onClick={() => setIsModalOpen(true)}
                className="bg-white/50 dark:bg-black/20 border border-gov-orange text-gov-orange font-semibold py-2 px-3 rounded-lg hover:bg-gov-orange/10 transition-all duration-300 text-sm shadow-sm flex items-center gap-2"
                aria-label={`Export ${props.reportTitle}`}
            >
                <ExportIcon />
                <span>Export</span>
            </button>
            <GovExportModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                {...props}
            />
        </>
    );
}