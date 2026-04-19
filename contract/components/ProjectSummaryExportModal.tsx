import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { Project } from '../types';
import { formatDate, formatCurrency, getTodayDateString, removeCurrencySymbol, formatNumber } from '../utils/formatters';
import { toast } from '../utils/toast';
import { COMPANY_DETAILS } from '../../constants';

// Declare external libraries
declare var jspdf: any;
declare var XLSX: any;

interface ReportItem {
    id: string;
    date: string;
    category: string;
    particulars: string;
    amount: number;
    notes?: string;
    supervisor?: string;
    source: string;
}

interface FinancialSummary {
    estimate: number;
    totalExpenses: number;
    totalBilled: number;
    balance: number;
    profit: number;
    utilization: number;
}

interface ProjectSummaryExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    project: Project;
    allExpenses: ReportItem[];
    summary: FinancialSummary;
}

const SummaryIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-gov-orange mb-4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>;

export const ProjectSummaryExportModal: React.FC<ProjectSummaryExportModalProps> = ({ isOpen, onClose, project, allExpenses, summary }) => {
    const [isExporting, setIsExporting] = useState<string | null>(null);

    // Data Preparation
    const reportDate = new Date().toLocaleDateString('en-IN');
    const targetDate = getTodayDateString(); 
    const todaysExpenses = allExpenses.filter(e => e.date.split('T')[0] === targetDate);
    const todayTotal = todaysExpenses.reduce((sum, e) => sum + e.amount, 0);

    const commonMetadata = [
        ['Project Name', project.name],
        ['Location', project.location],
        ['Contract Number', project.contract_number],
        ['Client/Dept', project.department || 'N/A'],
        ['Start Date', formatDate(project.start_date)],
        ['Report Generated On', reportDate],
    ];

    const financialData = [
        ['Total Estimate', formatCurrency(summary.estimate)],
        ['Total Expenses (Till Date)', formatCurrency(summary.totalExpenses)],
        ['Remaining Balance', formatCurrency(summary.balance)],
        ['Budget Utilization (%)', `${summary.utilization.toFixed(2)}%`],
        ['Total Billed (Income)', formatCurrency(summary.totalBilled)],
        ['Net Result (Billed - Exp)', formatCurrency(summary.profit)],
    ];

    const handleExport = async (format: 'pdf' | 'xlsx' | 'csv') => {
        setIsExporting(format);
        await new Promise(resolve => setTimeout(resolve, 500)); // UI Feedback

        const fileName = `Project_Summary_${project.name.replace(/ /g, '_')}_${toYYYYMMDD(new Date())}.${format}`;

        try {
            if (format === 'pdf') generatePDF(fileName);
            else if (format === 'xlsx') generateExcel(fileName);
            else if (format === 'csv') generateCSV(fileName);
            toast('Summary Report Exported Successfully', 'success');
        } catch (e) {
            console.error(e);
            toast('Failed to export report', 'error');
        } finally {
            setIsExporting(null);
            onClose();
        }
    };

    const generatePDF = (filename: string) => {
        const doc = new jspdf.jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        let yPos = 20;

        // Header
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor('#0A1A3B');
        doc.text("PROJECT SUMMARY REPORT", pageWidth / 2, yPos, { align: 'center' });
        yPos += 10;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor('#666666');
        doc.text(COMPANY_DETAILS.name, pageWidth / 2, yPos, { align: 'center' });
        yPos += 15;

        // Metadata Table
        doc.autoTable({
            startY: yPos,
            head: [['Project Details', '']],
            body: commonMetadata,
            theme: 'plain',
            styles: { fontSize: 10, cellPadding: 2 },
            columnStyles: { 0: { fontStyle: 'bold', width: 60 } },
        });
        yPos = (doc as any).lastAutoTable.finalY + 10;

        // Financial Summary Table
        doc.setFontSize(14);
        doc.setTextColor('#000000');
        doc.text("Financial Overview", 14, yPos);
        yPos += 5;

        // Correctly handle cleaning symbols while preserving percentage
        const sanitizedFinancialRows = financialData.map(row => [
            row[0], 
            removeCurrencySymbol(String(row[1]))
        ]);

        doc.autoTable({
            startY: yPos,
            head: [['Metric', 'Value (Rs / %)']],
            body: sanitizedFinancialRows,
            theme: 'grid',
            headStyles: { fillColor: '#0A1A3B', textColor: '#FFFFFF' },
            columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
        });
        yPos = (doc as any).lastAutoTable.finalY + 15;

        // Today's Expenses
        doc.setFontSize(14);
        doc.text(`Expenses for ${formatDate(targetDate)}`, 14, yPos);
        yPos += 5;

        const expenseRows = todaysExpenses.map(e => [
            e.category,
            e.particulars,
            e.supervisor || '-',
            formatNumber(e.amount)
        ]);

        if (expenseRows.length === 0) {
            doc.setFontSize(10);
            doc.setTextColor('#666666');
            doc.text("No expenses recorded for this date.", 14, yPos + 10);
        } else {
            doc.autoTable({
                startY: yPos,
                head: [['Category', 'Particulars', 'Supervisor', 'Amount']],
                body: expenseRows,
                theme: 'striped',
                headStyles: { fillColor: '#FF7A00', textColor: '#FFFFFF' },
                columnStyles: { 3: { halign: 'right' } },
                foot: [['', '', 'Total Today:', formatNumber(todayTotal)]],
                footStyles: { fillColor: '#F3F4F6', textColor: '#000000', fontStyle: 'bold', halign: 'right' }
            });
        }

        doc.save(filename);
    };

    const generateExcel = (filename: string) => {
        const wb = XLSX.utils.book_new();

        // Sheet 1: Summary
        const summaryWsData = [
            ['PROJECT SUMMARY REPORT'],
            ['Generated On', reportDate],
            [],
            ['PROJECT METADATA'],
            ...commonMetadata,
            [],
            ['FINANCIAL OVERVIEW'],
            ...financialData.map(row => [row[0], removeCurrencySymbol(String(row[1]))]),
        ];
        const summaryWs = XLSX.utils.aoa_to_sheet(summaryWsData);
        XLSX.utils.book_append_sheet(wb, summaryWs, "Summary");

        // Sheet 2: Today's Expenses
        const expenseHeader = ['Date', 'Category', 'Particulars', 'Amount', 'Supervisor', 'Source'];
        const expenseRows = todaysExpenses.map(e => [
            formatDate(e.date), e.category, e.particulars, e.amount, e.supervisor, e.source
        ]);
        const expenseWsData = [
            [`Expenses for ${formatDate(targetDate)}`],
            expenseHeader,
            ...expenseRows,
            [],
            ['', '', 'Total Today', todayTotal]
        ];
        const expenseWs = XLSX.utils.aoa_to_sheet(expenseWsData);
        XLSX.utils.book_append_sheet(wb, expenseWs, "Todays_Expenses");

        XLSX.writeFile(wb, filename);
    };

    const generateCSV = (filename: string) => {
        let csvContent = "data:text/csv;charset=utf-8,";
        
        // Metadata
        csvContent += "PROJECT SUMMARY REPORT\n";
        commonMetadata.forEach(row => csvContent += `${row[0]},"${row[1]}"\n`);
        csvContent += "\nFINANCIAL OVERVIEW\n";
        financialData.forEach(row => csvContent += `${row[0]},"${removeCurrencySymbol(String(row[1]))}"\n`);
        
        // Expenses
        csvContent += `\nEXPENSES FOR ${formatDate(targetDate)}\n`;
        csvContent += "Date,Category,Particulars,Amount,Supervisor,Source\n";
        todaysExpenses.forEach(e => {
            csvContent += `${formatDate(e.date)},"${e.category}","${e.particulars}",${e.amount},"${e.supervisor || ''}","${e.source}"\n`;
        });
        csvContent += `,,Total Today,${todayTotal}\n`;

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const toYYYYMMDD = (d: Date) => d.toISOString().split('T')[0];

    const btnClass = "w-full py-3 px-4 rounded-xl border flex items-center justify-center gap-3 font-semibold transition-all hover:-translate-y-1 hover:shadow-lg";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Export Project Summary" size="lg" footer={<button onClick={onClose} className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium px-4 py-2 rounded-lg">Cancel</button>}>
            <div className="flex flex-col items-center p-6 text-center">
                <SummaryIcon />
                <h3 className="text-xl font-bold text-gov-black dark:text-white mb-2">Project Financial Summary</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-sm">
                    Generate a comprehensive report including total estimates, expenses, balance, and a detailed breakdown of expenses for {formatDate(targetDate)}.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
                    <button onClick={() => handleExport('pdf')} disabled={!!isExporting} className={`${btnClass} bg-red-50 border-red-200 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400`}>
                        {isExporting === 'pdf' ? <Spinner className="w-5 h-5 text-red-600"/> : <span>📄 PDF Report</span>}
                    </button>
                    <button onClick={() => handleExport('xlsx')} disabled={!!isExporting} className={`${btnClass} bg-green-50 border-green-200 text-green-700 hover:bg-green-100 dark:bg-green-900/20 dark:border-green-900/50 dark:text-green-400`}>
                        {isExporting === 'xlsx' ? <Spinner className="w-5 h-5 text-green-600"/> : <span>📊 Excel Workbook</span>}
                    </button>
                    <button onClick={() => handleExport('csv')} disabled={!!isExporting} className={`${btnClass} bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100 dark:bg-orange-900/20 dark:border-orange-900/50 dark:text-orange-400`}>
                        {isExporting === 'csv' ? <Spinner className="w-5 h-5 text-orange-600"/> : <span>📋 CSV Data</span>}
                    </button>
                </div>
                
                <div className="mt-8 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg w-full text-left text-sm border border-gray-100 dark:border-gray-700">
                    <p className="font-semibold mb-2 text-gray-700 dark:text-gray-300">Preview Stats:</p>
                    <div className="grid grid-cols-2 gap-y-1 text-gray-600 dark:text-gray-400">
                        <span>Total Estimate:</span> <span className="font-mono font-medium">{formatCurrency(summary.estimate)}</span>
                        <span>Total Expenses:</span> <span className="font-mono font-medium">{formatCurrency(summary.totalExpenses)}</span>
                        <span>Balance:</span> <span className="font-mono font-medium">{formatCurrency(summary.balance)}</span>
                        <span>Utilization:</span> <span className="font-mono font-medium">{summary.utilization.toFixed(2)}%</span>
                        <span>Today's Total:</span> <span className="font-mono font-medium">{formatCurrency(todayTotal)}</span>
                    </div>
                </div>
            </div>
        </Modal>
    );
};