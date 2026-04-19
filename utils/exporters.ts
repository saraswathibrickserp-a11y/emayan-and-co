
import { formatCurrency, formatDate } from './formatters';
import { CompanyProfile } from '../types';

// Add declarations for CDN-loaded libraries to satisfy TypeScript
declare var XLSX: any;
declare var jspdf: any;

const COLORS = {
    BLACK: [15, 23, 42] as [number, number, number],      // slate-900
    GRAY_TEXT: [100, 116, 139] as [number, number, number], // slate-500
    GRAY_LIGHT: [248, 250, 252] as [number, number, number], // slate-50
    GRAY_BORDER: [226, 232, 240] as [number, number, number], // slate-200
    WHITE: [255, 255, 255] as [number, number, number]
};

// Helper to sanitize text and headers for file export
const sanitizeText = (text: string | number): string => {
    return String(text).replace(/₹/g, 'Rs.');
};

const sanitizeHeaders = (headers: string[]): string[] => {
    return headers.map(h => sanitizeText(h));
};

const downloadFile = (filename: string, content: string | ArrayBuffer, mimeType: string) => {
    const element = document.createElement("a");
    const file = new Blob([content], { type: mimeType });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element); 
    element.click();
    document.body.removeChild(element);
};

export const exportToCsv = (filename: string, headers: string[], data: (string | number)[][], headerContent: string = '') => {
    const cleanHeaders = sanitizeHeaders(headers);
    const csvRows = [
        cleanHeaders.join(','),
        ...data.map(row => 
            row.map(val => {
                const escaped = sanitizeText(val ?? '').replace(/"/g, '""');
                return `"${escaped}"`;
            }).join(',')
        )
    ];
    const csvContent = headerContent + csvRows.join('\n');
    downloadFile(filename, csvContent, 'text/csv;charset=utf-8;');
};

// FIX: Relaxed types for data and headerRows to any[][] to resolve assignability issues with numeric values in spreadsheet rows.
export const exportToXlsx = (title: string, headers: string[], data: any[][], filename: string, headerRows: any[][] = []) => {
    if (typeof XLSX === 'undefined') {
        throw new Error('Excel library (XLSX) not loaded');
    }
    const cleanHeaders = sanitizeHeaders(headers);
    const ws_data = [...headerRows, cleanHeaders, ...data.map(row => row.map(cell => typeof cell === 'string' ? sanitizeText(cell) : cell))];
    const ws = XLSX.utils.aoa_to_sheet(ws_data);

    const headerRowIndex = headerRows.length;
    
    if (ws['!ref']) {
        const columnWidths = cleanHeaders.map((header, i) => {
            const headerWidth = header.length;
            const dataWidths = data.map(row => String(row[i] || '').length);
            return { wch: Math.max(headerWidth, ...dataWidths) + 2 };
        });
        ws['!cols'] = columnWidths;
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, title.substring(0, 31));
    XLSX.writeFile(wb, filename);
};

// FIX: Relaxed types for data to any[][] to match liberal XLSX and PDF body expectations.
export const exportToPdf = (
    reportTitle: string,
    headers: string[],
    data: any[][],
    filename: string,
    companyProfile: CompanyProfile,
    headerDetails: { label: string, value: string }[] = []
) => {
    const jsPDFClass = (window as any).jspdf?.jsPDF || (window as any).jsPDF;
    if (!jsPDFClass) throw new Error('PDF library (jsPDF) not loaded');

    const cleanHeaders = sanitizeHeaders(headers);
    const isLandscape = cleanHeaders.length > 6;
    const doc = new jsPDFClass({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'pt',
        format: 'a4'
    });

    const BRAND_PRIMARY = '#FF7A00'; 
    const SLATE_DARK = '#0F172A';    
    const GRAY_LIGHT = '#F8FAFC';
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 40;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...COLORS.BLACK);
    doc.text(sanitizeText(companyProfile.name).toUpperCase(), pageWidth / 2, yPos, { align: 'center' });
    yPos += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor('#64748B');
    const companyAddress = doc.splitTextToSize(sanitizeText(companyProfile.address).replace(/\n/g, ', '), 80);
    doc.text(companyAddress, pageWidth / 2, yPos, { align: 'center' });
    yPos += 14;
    doc.text(`Contact: ${companyProfile.mobile} | GSTIN: ${companyProfile.gst}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 20;

    doc.setDrawColor(BRAND_PRIMARY);
    doc.setLineWidth(1.5);
    doc.line(40, yPos, pageWidth - 40, yPos);
    yPos += 25;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(SLATE_DARK);
    doc.text(sanitizeText(reportTitle).toUpperCase(), 40, yPos);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    doc.text(`Generated on: ${dateStr}`, pageWidth - 40, yPos, { align: 'right' });
    yPos += 15;

    const filters = headerDetails.filter(d => !d.label.toLowerCase().includes("company"));
    if (filters.length > 0) {
        doc.setTextColor('#64748B');
        const filterStr = filters.map(f => `${sanitizeText(f.label)}: ${sanitizeText(f.value)}`).join(' | ');
        doc.text(filterStr, 40, yPos);
        yPos += 15;
    }
    yPos += 10;

    const columnStyles: any = {};
    cleanHeaders.forEach((h, i) => {
        const lowerH = h.toLowerCase();
        if (lowerH.includes('rs') || lowerH.includes('cost') || 
            lowerH.includes('amount') || lowerH.includes('qty') || lowerH.includes('produced') || 
            lowerH.includes('kg') || lowerH.includes('sold')) {
            columnStyles[i] = { halign: 'right' };
        }
    });

    const summaryIndex = data.findIndex(row => row.some(cell => String(cell).includes('GRAND TOTAL') || String(cell).includes('Summary')));
    const bodyData = summaryIndex > -1 ? data.slice(0, summaryIndex) : data;
    const footerData = summaryIndex > -1 ? data.slice(summaryIndex) : [];

    (doc as any).autoTable({
        startY: yPos,
        head: [cleanHeaders],
        body: bodyData.map(row => row.map(cell => typeof cell === 'string' ? sanitizeText(cell) : cell)).filter(row => row.some(cell => cell !== '')), 
        theme: 'plain',
        styles: {
            fontSize: isLandscape ? 7.5 : 8.5,
            textColor: SLATE_DARK,
            cellPadding: 4,
            valign: 'middle',
            font: 'helvetica'
        },
        headStyles: {
            fillColor: SLATE_DARK,
            textColor: '#FFFFFF',
            fontStyle: 'bold',
            halign: 'center',
        },
        alternateRowStyles: { fillColor: GRAY_LIGHT },
        columnStyles: columnStyles,
        margin: { left: 40, right: 40 },
        didDrawPage: (hookData: any) => {
            const pageCount = doc.internal.getNumberOfPages();
            doc.setFontSize(8);
            doc.setTextColor('#94A3B8');
            doc.text(`FlyAsh ERP - Operational Report`, 40, pageHeight - 20);
            doc.text(`Page ${hookData.pageNumber} of ${pageCount}`, pageWidth - 40, pageHeight - 20, { align: 'right' });
        }
    });

    if (footerData.length > 0) {
        let finalY = (doc as any).lastAutoTable.finalY + 30;
        if (finalY > pageHeight - 100) {
            doc.addPage();
            finalY = 50;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(SLATE_DARK);
        doc.text("REPORT SUMMARY", 40, finalY);
        finalY += 20;
        footerData.forEach(row => {
            const label = row[1];
            const value = row[2] || row[3] || row[4];
            if (label && value && label !== 'Summary') {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.text(sanitizeText(String(label)), 50, finalY);
                doc.setFont('helvetica', 'bold');
                const valStr = typeof value === 'number' ? formatCurrency(value) : sanitizeText(String(value));
                doc.text(valStr, 200, finalY, { align: 'right' });
                finalY += 16;
            }
        });
    }
    doc.save(filename);
};

// FIX: Added missing export exportAttendanceListToXlsx to resolve import errors in Attendance pages.
export const exportAttendanceListToXlsx = (
    title: string,
    headers: string[],
    data: any[][],
    filename: string,
    summary: { totalPresent: number; totalAbsent: number; totalHalfDay: number; totalLoad: number; totalWorkers: number }
) => {
    if (typeof XLSX === 'undefined') {
        throw new Error('Excel library (XLSX) not loaded');
    }
    const headerRows = [
        ['Attendance Summary'],
        ['Total Workers', summary.totalWorkers],
        ['Present', summary.totalPresent],
        ['Absent', summary.totalAbsent],
        ['Half Day', summary.totalHalfDay],
        ['Load', summary.totalLoad],
        []
    ];
    exportToXlsx(title, headers, data, filename, headerRows);
};

// FIX: Added missing export exportAttendanceListToPdf to resolve import errors in Attendance pages.
export const exportAttendanceListToPdf = (
    reportTitle: string,
    headers: string[],
    data: any[][],
    filename: string,
    companyProfile: CompanyProfile,
    summary: { totalPresent: number; totalAbsent: number; totalHalfDay: number; totalLoad: number; totalWorkers: number }
) => {
    const headerDetails = [
        { label: 'Total Workers', value: String(summary.totalWorkers) },
        { label: 'Present', value: String(summary.totalPresent) },
        { label: 'Absent', value: String(summary.totalAbsent) },
        { label: 'Half Day', value: String(summary.totalHalfDay) },
        { label: 'Load', value: String(summary.totalLoad) },
    ];
    exportToPdf(reportTitle, headers, data, filename, companyProfile, headerDetails);
};
