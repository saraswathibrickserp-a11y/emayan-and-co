
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { toast } from '../utils/toast';
import { parseExcelFile } from '../utils/importUtils';

declare var XLSX: any;

type Step = 'upload' | 'preview' | 'importing';

export interface ImportColumn {
  key: string;
  label: string;
  hint?: string;
}

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: any[]) => { imported: number; skipped: number } | Promise<{ imported: number; skipped: number }>;
  entityName: string;
  columns: ImportColumn[];
  sampleData: (string | number)[][];
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport, entityName, columns, sampleData }) => {
    const [step, setStep] = useState<Step>('upload');
    const [fileName, setFileName] = useState<string | null>(null);
    const [parsedData, setParsedData] = useState<any[]>([]);

    const resetState = () => {
        setStep('upload');
        setFileName(null);
        setParsedData([]);
    };

    const handleFileSelect = async (file: File | null) => {
        if (!file) return;
        if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
            toast('Please upload a valid .xlsx, .xls, or .csv file.', 'error');
            return;
        }

        setFileName(file.name);
        setStep('importing'); // Use 'importing' as a loading state for parsing

        try {
            const data = await parseExcelFile(file);
            setParsedData(data);
            setStep('preview');
        } catch (error) {
            toast('Failed to parse the file. Please check its format.', 'error');
            resetState();
        }
    };
    
    const handleImport = async () => {
        setStep('importing');
        try {
            // Support both synchronous and asynchronous onImport
            const result = await Promise.resolve(onImport(parsedData));
            const { imported, skipped } = result;
            
            toast(`${imported} ${entityName.toLowerCase()} records imported. ${skipped} rows skipped due to errors.`, 'success');
            onClose();
            // Reset after a delay to allow the modal to close gracefully
            setTimeout(resetState, 300);
        } catch (error) {
            console.error("Import failed", error);
            toast('Import process failed.', 'error');
            setStep('preview');
        }
    };
    
     const handleDownloadTemplate = () => {
        const headers = columns.map(c => c.label);
        const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, `${entityName} Data`);
        XLSX.writeFile(wb, `${entityName}_Import_Template.xlsx`);
        toast('Template downloaded!', 'success');
    };

    const handleModalClose = () => {
        resetState();
        onClose();
    };

    const renderContent = () => {
        switch (step) {
            case 'upload':
                return <UploadStep onFileSelect={handleFileSelect} onDownloadTemplate={handleDownloadTemplate} />;
            case 'preview':
                return <PreviewStep data={parsedData} columns={columns} onImport={handleImport} onBack={resetState} />;
            case 'importing':
                return <ImportingStep message={fileName ? 'Parsing file...' : 'Importing data...'} />;
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={handleModalClose} title={`Import ${entityName}`} size="4xl" footer={<></>}>
            {renderContent()}
        </Modal>
    );
};


const UploadStep: React.FC<{ onFileSelect: (file: File | null) => void, onDownloadTemplate: () => void }> = ({ onFileSelect, onDownloadTemplate }) => {
    return (
        <div className="p-4 text-center">
            <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); onFileSelect(e.dataTransfer.files[0]); }}
                className="p-12 border-2 border-dashed border-border dark:border-dark-border rounded-xl bg-content-area dark:bg-dark-content-area/50"
            >
                <p className="font-semibold text-text-primary dark:text-dark-text-primary">Drag & Drop your Excel/CSV file here</p>
                <p className="text-sm text-text-secondary dark:text-dark-text-secondary mt-1">or</p>
                <label className="mt-2 inline-block bg-primary text-white font-semibold py-2 px-4 rounded-lg cursor-pointer hover:bg-primary-hover transition-colors">
                    Browse File
                    <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={(e) => onFileSelect(e.target.files ? e.target.files[0] : null)} />
                </label>
            </div>
            <div className="mt-4">
                <button onClick={onDownloadTemplate} className="text-sm text-primary dark:text-dark-primary hover:underline">Download Template File</button>
            </div>
        </div>
    );
};

const PreviewStep: React.FC<{ data: any[], columns: ImportColumn[], onImport: () => void, onBack: () => void }> = ({ data, columns, onImport, onBack }) => {
    const previewHeaders = Object.keys(data[0] || {});
    return (
        <div className="space-y-4">
            <div className="max-h-80 overflow-y-auto border rounded-lg">
                <table className="w-full text-xs">
                    <thead className="bg-row-alt dark:bg-dark-row-alt sticky top-0">
                        <tr>
                            {previewHeaders.map(header => <th key={header} className="p-2 text-left font-semibold">{header}</th>)}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border dark:divide-dark-border">
                        {data.slice(0, 10).map((row, i) => (
                            <tr key={i}>
                                {previewHeaders.map(header => <td key={header} className="p-2 truncate max-w-[150px]">{String(row[header] ?? '')}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center">
                <button onClick={onBack} className="text-sm text-primary dark:text-dark-primary hover:underline">Back</button>
                <button onClick={onImport} className="bg-primary text-white font-semibold py-2 px-6 rounded-lg">
                    Import {data.length} Records
                </button>
            </div>
        </div>
    );
};

const ImportingStep: React.FC<{ message: string }> = ({ message }) => (
    <div className="p-12 text-center flex flex-col items-center justify-center">
        <Spinner className="w-12 h-12 text-primary dark:text-dark-primary" />
        <p className="mt-4 font-semibold text-lg">{message}</p>
    </div>
);
