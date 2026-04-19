import React, { useState, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateProjectHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { Project } from '../types';

export interface ExportColumn<T> {
    header: string;
    accessor: (item: T) => string | number;
}

interface GovExportModalProps<T> {
    isOpen: boolean;
    onClose: () => void;
    allData: T[];
    selectedIds?: string[];
    dataIdKey: keyof T;
    columns: ExportColumn<T>[];
    fileNamePrefix: string;
    reportTitle: string;
    project?: Project;
    filters?: Record<string, string | number>;
}

export function GovExportModal<T>({ isOpen, onClose, allData, selectedIds, dataIdKey, columns, fileNamePrefix, reportTitle, project, filters }: GovExportModalProps<T>) {
    const [format, setFormat] = useState<'xlsx' | 'csv' | 'pdf'>('xlsx');
    const [scope, setScope] = useState<'all' | 'selected'>('all');
    const [isExporting, setIsExporting] = useState(false);

    const hasSelection = selectedIds && selectedIds.length > 0;

    const selectedData = useMemo(() => {
        if (!hasSelection) return [];
        const selectionSet = new Set(selectedIds);
        return allData.filter(item => selectionSet.has((item as any)[dataIdKey]));
    }, [allData, selectedIds, dataIdKey, hasSelection]);

    const dataToExport = (scope === 'selected' && hasSelection) ? selectedData : allData;
    const previewData = dataToExport.slice(0, 5);

    const headers = useMemo(() => columns.map(c => c.header), [columns]);

    const handleExport = async () => {
        setIsExporting(true);
        
        if (dataToExport.length === 0) {
            toast('No data to export.', 'warning');
            setIsExporting(false);
            onClose();
            return;
        }
        
        const exportRows = dataToExport.map(item => columns.map(col => col.accessor(item)));
        const date = new Date().toISOString().split('T')[0];
        const safePrefix = fileNamePrefix.replace(/ /g, '_');
        const fileName = `${safePrefix}_${date}.${format}`;
        
        const headerInfo = project ? generateProjectHeader(project, reportTitle, filters) : null;

        try {
            await new Promise(resolve => setTimeout(resolve, 300));
            if (format === 'xlsx') {
                exportToXlsx(reportTitle, headers, exportRows, fileName, headerInfo?.excel);
            } else if (format === 'csv') {
                exportToCsv(fileName, headers, exportRows, headerInfo?.csv);
            } else if (format === 'pdf') {
                exportToPdf(reportTitle, headers, exportRows, fileName, headerInfo?.pdf);
            }
            toast(`Exported ${dataToExport.length} rows successfully.`, 'success');
        } catch (error) {
            toast('An error occurred during export.', 'error');
            console.error(error);
        } finally {
            setIsExporting(false);
            onClose();
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Export ${reportTitle}`}
            size="3xl"
            footer={<>
                <button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                <button onClick={handleExport} disabled={isExporting} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                    {isExporting ? <Spinner /> : `Export File`}
                </button>
            </>}
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Options */}
                <div className="space-y-6">
                    <div>
                        <h3 className="font-semibold mb-2">Format</h3>
                        <div className="grid grid-cols-3 gap-2">
                            <RadioOption name="format" value="xlsx" checked={format === 'xlsx'} onChange={setFormat} label="Excel (.xlsx)" />
                            <RadioOption name="format" value="csv" checked={format === 'csv'} onChange={setFormat} label="CSV (.csv)" />
                            <RadioOption name="format" value="pdf" checked={format === 'pdf'} onChange={setFormat} label="PDF (.pdf)" />
                        </div>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-2">Data Scope</h3>
                         <div className="flex gap-2">
                            <RadioOption name="scope" value="all" checked={scope === 'all'} onChange={setScope} label={`All Filtered (${allData.length})`} />
                            <RadioOption name="scope" value="selected" checked={scope === 'selected'} onChange={setScope} label={`Selected (${selectedData.length})`} disabled={!hasSelection} />
                        </div>
                    </div>
                </div>
                {/* Preview */}
                <div>
                     <h3 className="font-semibold mb-2">Data Preview (first 5 rows)</h3>
                     <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-100 dark:bg-gray-800/50">
                                <tr>
                                    {headers.map(h => <th key={h} className="p-2 text-left font-medium">{h}</th>)}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {previewData.map((item, rowIndex) => (
                                    <tr key={rowIndex}>
                                        {columns.map((col, colIndex) => (
                                            <td key={colIndex} className="p-2 truncate max-w-[100px]">{col.accessor(item)}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {previewData.length === 0 && <p className="text-center p-4 text-gray-500">No data to preview.</p>}
                     </div>
                </div>
            </div>
        </Modal>
    );
}

const RadioOption: React.FC<{name: string, value: string, checked: boolean, onChange: (val: any) => void, label: string, disabled?: boolean}> = ({name, value, checked, onChange, label, disabled}) => (
    <label className={`flex-1 p-3 border rounded-lg text-center text-sm cursor-pointer transition-colors ${disabled ? 'cursor-not-allowed opacity-50' : ''} ${checked ? 'bg-gov-orange/10 border-gov-orange text-gov-orange font-semibold' : 'bg-white dark:bg-gray-800/30 border-gray-300 dark:border-gray-700 hover:border-gray-400'}`}>
        <input type="radio" name={name} value={value} checked={checked} onChange={e => onChange(e.target.value)} className="sr-only" disabled={disabled} />
        {label}
    </label>
);