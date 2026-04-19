import React, { useState } from 'react';
import { ExportModal } from './ExportModal';
import { CompanyProfile } from '../types';

export interface ExportProps {
    getData: () => (string | number)[][];
    headers: string[];
    fileNamePrefix: string;
    reportTitle: string;
    filters?: Record<string, string | number>;
    companyProfile?: CompanyProfile;
}

const ExportIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>
    </svg>
);

export const Export: React.FC<ExportProps> = ({ getData, headers, fileNamePrefix, reportTitle, filters, companyProfile }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <button
                onClick={() => setIsModalOpen(true)}
                className="bg-white/50 dark:bg-dark-card/50 border border-primary dark:border-dark-primary text-primary dark:text-dark-primary font-semibold py-2 px-4 rounded-lg hover:bg-primary/10 dark:hover:bg-dark-primary/10 hover:shadow-glow-primary/50 dark:hover:shadow-glow-primary-dark/50 transition-all duration-300 text-sm shadow-md flex items-center gap-2"
                aria-label={`Export ${reportTitle}`}
            >
                <ExportIcon />
                <span>Export</span>
            </button>
            <ExportModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                getData={getData}
                headers={headers}
                fileNamePrefix={fileNamePrefix}
                reportTitle={reportTitle}
                filters={filters}
                companyProfile={companyProfile}
            />
        </>
    );
};
