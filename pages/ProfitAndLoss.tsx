

import React, { useState, useMemo } from 'react';
import { Card } from '../components/Card';
import { AppStateHook, Material } from '../types';
import { calculatePnlSummary, processTransactions } from '../utils/calculations';
import { formatCurrency, getTodayDateString, getDateStringDaysAgo, formatDate, formatNumber } from '../utils/formatters';
import { ExportDropdown } from '../components/ExportDropdown';
import { exportToCsv, exportToXlsx, exportToPdf } from '../utils/exporters';
import { generateCompanyHeader } from '../utils/exportHelpers';
import { toast } from '../utils/toast';
import { Spinner } from '../components/Spinner';

export const ProfitAndLoss: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state } = appState;
    
    const [startDate, setStartDate] = useState(getDateStringDaysAgo(30));
    const [endDate, setEndDate] = useState(getTodayDateString());

    const { summary, filteredSales, filteredProduction, filteredExpenses, filteredSalaries, productionMaterialSummary } = useMemo(() => {
        if (!state) return { summary: { totalRevenue: 0, totalCogs: 0, grossProfit: 0, grossMargin: 0, totalExpenses: 0, totalSalaries: 0, totalOperatingExpenses: 0, netProfit: 0, netMargin: 0 }, filteredSales: [], filteredProduction: [], filteredExpenses: [], filteredSalaries: [], productionMaterialSummary: {} as Record<Material, { quantityUsed: number; costOfUsage: number }> };
        const { salesWithCogs } = processTransactions(state);
        const dateRange = { start: startDate, end: endDate };
        
        // FIX: Added missing state.salaryRecords argument to calculatePnlSummary
        const summary = calculatePnlSummary(salesWithCogs, state.expenses, state.salaryRecords, dateRange);
        
        const filteredSales = salesWithCogs.filter(s => s.date >= startDate && s.date <= endDate).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const filteredProduction = state.productionRuns.filter(p => p.date >= startDate && p.date <= endDate);
        const filteredExpenses = state.expenses.filter(e => e.date >= startDate && e.date <= endDate).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const filteredSalaries = state.salaryRecords.filter(r => r.date >= startDate && r.date <= endDate).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const productionMaterialSummary: Record<Material, { quantityUsed: number; costOfUsage: number }> = filteredProduction.reduce((acc, run) => {
            for (const material of state.materials) {
                const consumption = run.materialConsumption[material];
                if (consumption) {
                    if (!acc[material]) {
                        acc[material] = { quantityUsed: 0, costOfUsage: 0 };
                    }
                    acc[material].quantityUsed += consumption.quantityUsed;
                    acc[material].costOfUsage += consumption.costOfUsage;
                }
            }
            return acc;
        }, {} as Record<Material, { quantityUsed: number; costOfUsage: number }>);

        return { summary, filteredSales, filteredProduction, filteredExpenses, filteredSalaries, productionMaterialSummary };
    }, [startDate, endDate, state]);
    
    const handleExport = (format: 'xlsx' | 'pdf' | 'csv') => {
        const reportTitle = "Profit & Loss Statement";
        const headers = ['Description', 'Amount (Rs)'];
        const data = [
            ['Total Revenue', summary.totalRevenue],
            ['Cost of Goods Sold (COGS)', summary.totalMaterialCost],
            ['Operating Expenses (Indirect + Payroll)', summary.totalExpenses],
            ['Net Profit', summary.netProfit],
        ];
        
        if (data.length === 0) {
            toast('No data to export.', 'warning');
            return;
        }
        
        const date = new Date().toISOString().split('T')[0];
        const fileName = `Profit_And_Loss_${date}.${format}`;
        const currentProfile = state.settings.companyProfile;
        const headerInfo = generateCompanyHeader(reportTitle, currentProfile, {
            'Start Date': formatDate(startDate),
            'End Date': formatDate(endDate),
        });

        try {
            if (format === 'xlsx') exportToXlsx(reportTitle, headers, data, fileName, headerInfo.excel);
            else if (format === 'csv') exportToCsv(fileName, headers, data, headerInfo.csv);
            else if (format === 'pdf') {
                exportToPdf(reportTitle, headers, data, fileName, currentProfile, headerInfo.pdf);
            }
            toast(`Exported as ${format.toUpperCase()} successfully!`, 'success');
        } catch (error) {
            console.error(error);
            toast('Export failed.', 'error');
        }
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:text-dark-text-primary";

    if (!state) return <Spinner />;

    return (
        <div className="space-y-6">
            <Card title="Profit & Loss Summary">
                <div className="flex flex-wrap items-end gap-4">
                    <div>
                        <label className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">From Date</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClasses}/>
                    </div>
                    <div>
                        <label className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">To Date</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClasses}/>
                    </div>
                    <ExportDropdown
                        onExportExcel={() => handleExport('xlsx')}
                        onExportCSV={() => handleExport('csv')}
                        onExportPDF={() => handleExport('pdf')}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
                    <div className="p-4 bg-white/50 dark:bg-dark-card/50 rounded-xl border border-border dark:border-dark-border shadow-md">
                        <h3 className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">Total Revenue</h3>
                        <p className="text-2xl font-bold font-mono mt-1 text-positive dark:text-dark-positive">{formatCurrency(summary.totalRevenue)}</p>
                    </div>
                    <div className="p-4 bg-white/50 dark:bg-dark-card/50 rounded-xl border border-border dark:border-dark-border shadow-md">
                        <h3 className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">Total Material Cost (COGS)</h3>
                        <p className="text-2xl font-bold font-mono mt-1 text-warning dark:text-dark-warning">{formatCurrency(summary.totalMaterialCost)}</p>
                    </div>
                    <div className="p-4 bg-white/50 dark:bg-dark-card/50 rounded-xl border border-border dark:border-dark-border shadow-md">
                        <h3 className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">Total Expenses</h3>
                        <p className="text-2xl font-bold font-mono mt-1 text-negative dark:text-dark-negative">{formatCurrency(summary.totalExpenses)}</p>
                    </div>
                    <div className="p-4 bg-white/50 dark:bg-dark-card/50 rounded-xl border border-border dark:border-dark-border shadow-md">
                        <h3 className="text-sm font-medium text-text-secondary dark:text-dark-text-secondary">Net Profit</h3>
                        <p className={`text-2xl font-bold font-mono mt-1 ${summary.netProfit >= 0 ? 'text-positive dark:text-dark-positive' : 'text-negative dark:text-dark-negative'}`}>{formatCurrency(summary.netProfit)}</p>
                    </div>
                </div>
            </Card>

            <Card title="Sales Details" contentClassName="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-row-alt dark:bg-dark-row-alt text-xs text-text-secondary dark:text-dark-text-secondary uppercase">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Date</th>
                                <th className="px-6 py-3 font-semibold">Particulars</th>
                                <th className="px-6 py-3 text-right">Bricks Sold</th>
                                <th className="px-6 py-3 text-right">Revenue (₹)</th>
                                <th className="px-6 py-3 text-right">COGS (₹)</th>
                                <th className="px-6 py-3 text-right">Gross Profit (₹)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border">
                            {filteredSales.map(s => (
                                <tr key={s.id} className="hover:bg-primary/5 dark:hover:bg-dark-primary/5">
                                    <td className="px-6 py-4 whitespace-nowrap">{formatDate(s.date)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{s.particulars}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono">{formatNumber(s.bricksSold || 0, 0)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-positive dark:text-dark-positive">{formatCurrency(s.amount)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-warning dark:text-dark-warning">{formatCurrency(s.cogs || 0)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono">{formatCurrency(s.amount - (s.cogs || 0))}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Payroll Details" contentClassName="p-0">
                    <div className="overflow-x-auto max-h-[400px]">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-row-alt dark:bg-dark-row-alt text-xs text-text-secondary dark:text-dark-text-secondary uppercase">
                                <tr>
                                    <th className="px-6 py-3 font-semibold">Date</th>
                                    <th className="px-6 py-3 font-semibold">Worker</th>
                                    <th className="px-6 py-3 text-right">Salary (₹)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border dark:divide-dark-border">
                                {filteredSalaries.map(r => (
                                    <tr key={r.id} className="hover:bg-primary/5 dark:hover:bg-dark-primary/5">
                                        <td className="px-6 py-4 whitespace-nowrap">{formatDate(r.date)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-medium">{r.workers?.name || 'Worker'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-negative">{formatCurrency(r.salary)}</td>
                                    </tr>
                                ))}
                                {filteredSalaries.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="text-center py-8 text-text-secondary dark:text-dark-text-secondary">No payroll in this period.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <Card title="Expense Details" contentClassName="p-0">
                    <div className="overflow-x-auto max-h-[400px]">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-row-alt dark:bg-dark-row-alt text-xs text-text-secondary dark:text-dark-text-secondary uppercase">
                                <tr>
                                    <th className="px-6 py-3 font-semibold">Date</th>
                                    <th className="px-6 py-3 font-semibold">Category</th>
                                    <th className="px-6 py-3 text-right">Amount (₹)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border dark:divide-dark-border">
                                {filteredExpenses.map(e => (
                                    <tr key={e.id} className="hover:bg-primary/5 dark:hover:bg-dark-primary/5">
                                        <td className="px-6 py-4 whitespace-nowrap">{formatDate(e.date)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">{e.category}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-negative dark:text-dark-negative">{formatCurrency(e.amount)}</td>
                                    </tr>
                                ))}
                                {filteredExpenses.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="text-center py-8 text-text-secondary dark:text-dark-text-secondary">No expenses in this period.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </div>
    );
};