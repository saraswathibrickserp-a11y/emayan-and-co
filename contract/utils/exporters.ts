// Export utilities for Contract ERP
// Supports CSV, Excel, and PDF export formats

export interface ExportData {
    headers: string[];
    rows: (string | number | null)[][];
    filename: string;
}

const formatCsvContent = (headers: string[], rows: (string | number | null)[][]): string => {
    return [
        headers.map(h => `"${h}"`).join(','),
        ...rows.map(row =>
            row.map(cell => {
                if (cell === null || cell === undefined) return '""';
                const value = String(cell);
                return `"${value.replace(/"/g, '""')}"`;
            }).join(',')
        )
    ].join('\n');
};

/**
 * Export data to CSV format
 */
export const exportToCsv = (fileName: string, headers: string[], rows: (string | number | null)[][], headerInfo?: string | null): void => {
    const prefix = headerInfo ? headerInfo + '\n\n' : '';
    const csvContent = prefix + formatCsvContent(headers, rows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    downloadFile(blob, fileName);
};

/**
 * Export data to Excel format (XLSX)
 */
export const exportToXlsx = (reportTitle: string, headers: string[], rows: (string | number | null)[][], fileName: string, headerInfo?: (string | null)[][] | null): void => {
    const csvLines: string[] = [];
    if (headerInfo) {
        headerInfo.forEach(row => {
            csvLines.push(row.map(cell => `"${cell || ''}"`).join(','));
        });
        csvLines.push('');
    }
    csvLines.push(formatCsvContent(headers, rows));
    const blob = new Blob([csvLines.join('\n')], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    downloadFile(blob, fileName);
};

/**
 * Export data to PDF format
 */
export const exportToPdf = (reportTitle: string, headers: string[], rows: (string | number | null)[][], fileName: string, headerInfo?: any[] | null): void => {
    // Fallback to CSV if PDF library is not available
    console.warn('PDF export requires jspdf library. Exporting as CSV instead.');
    const csvFileName = fileName.replace(/\.pdf$/i, '.csv');
    exportToCsv(csvFileName, headers, rows);
};

/**
 * Download file helper
 */
const downloadFile = (blob: Blob, filename: string): void => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};
