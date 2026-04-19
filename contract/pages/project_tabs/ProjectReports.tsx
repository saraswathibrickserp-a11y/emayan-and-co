import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook } from '../../types';
import { formatDate, formatCurrency, toYYYYMMDD, getTodayDateString } from '../../../utils/formatters';
import { exportToXlsx, exportToPdf } from '../../utils/exporters';
import { toast } from '../../../utils/toast';
import { ProjectSummaryExportModal } from '../../components/ProjectSummaryExportModal';
import { Spinner } from '../../../components/Spinner';

type SelectionMode = 'today' | 'range' | 'weekly' | 'monthly';

// Icons
const SummaryIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>;
const DailyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const ExcelIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>;
const PdfIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;

export const ProjectReports: React.FC<{ project: Project; appState: GovAppStateHook; }> = ({ project, appState }) => {
    const { state } = appState;

    const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
    const [mode, setMode] = useState<SelectionMode>('today');
    const [isExporting, setIsExporting] = useState<'xlsx' | 'pdf' | null>(null);

    const [range, setRange] = useState({ 
        start: toYYYYMMDD(new Date(new Date().setMonth(new Date().getMonth() - 1))), 
        end: getTodayDateString() 
    });
    
    const [week, setWeek] = useState(''); 
    const [month, setMonth] = useState('');

    const allProjectExpenses = useMemo(() => {
        const projectLedgers = state.ledgers.filter(l => l.project_id === project.id);
        const ledgerIds = new Set(projectLedgers.map(l => l.id));
        const supervisorMap = new Map(state.supervisors.map(s => [s.id, s.name]));

        const ledgerExps = state.ledger_expenses
            .filter(le => ledgerIds.has(le.ledger_id))
            .map(le => {
                const parent = projectLedgers.find(l => l.id === le.ledger_id);
                return {
                    id: le.id,
                    date: le.date,
                    category: le.category,
                    particulars: le.title,
                    amount: le.amount,
                    supervisor: parent?.supervisor_id ? supervisorMap.get(parent.supervisor_id) : undefined,
                    source: 'Ledger'
                };
            });

        const materialExps = state.material_purchases.filter(p => p.project_id === project.id).map(p => ({
            id: p.id, date: p.date, category: 'Material', particulars: `Purchase: ${state.material_master.find(m => m.id === p.material_id)?.name || 'Material'}`, amount: p.total_expenses, source: 'Purchase'
        }));

        const plantExps = state.plant_logs.filter(p => p.project_id === project.id).map(p => ({
            id: p.id, date: p.date, category: 'Equipment', particulars: `Log: ${state.plant.find(pl => pl.id === p.plant_id)?.name || 'Equipment'}`, amount: p.total_cost, source: 'Equipment'
        }));

        const plantExpenses = state.plant_expenses.filter(p => p.project_id === project.id).map(p => ({
            id: p.id, date: p.date, category: 'Equipment', particulars: p.particulars, amount: p.amount, source: 'Equipment'
        }));

        const vehicleExps = state.vehicle_logs.filter(v => v.project_id === project.id).map(v => ({
            id: v.id, date: v.date, category: 'Vehicle', particulars: `Vehicle Log: ${v.vehicle_name}`, amount: v.total_cost, source: 'Vehicle'
        }));

        const otherExps = state.other_expenses.filter(o => o.project_id === project.id).map(o => ({
            id: o.id, date: o.date, category: o.category, particulars: o.particulars, amount: o.amount, source: 'Other'
        }));

        const commissionExps = state.commissions.filter(c => c.project_id === project.id).map(c => ({
            id: c.id, date: c.date, category: 'Commission', particulars: `Commission: ${c.person_name} (${c.role})`, amount: c.amount, source: 'Commission'
        }));

        return [...ledgerExps, ...materialExps, ...plantExps, ...plantExpenses, ...vehicleExps, ...otherExps, ...commissionExps].sort((a, b) => b.date.localeCompare(a.date));
    }, [state, project.id]);

    const projectSummary = useMemo(() => {
        const financial = appState.getProjectFinancialSummary(project.id) || { contract_estimate: 0, totalExpenses: 0, remainingBalance: 0, expensePercentage: 0 };
        const pnl = appState.getPNLDataForProject(project.id, '1970-01-01', '9999-12-31') || { totalIncome: 0, netResult: 0 };
        return { estimate: financial.contract_estimate, totalExpenses: financial.totalExpenses, totalBilled: pnl.totalIncome, balance: financial.remainingBalance, profit: pnl.netResult, utilization: financial.expensePercentage };
    }, [project.id, state, appState]);

    const getDatesForExport = (): { start: string, end: string, label: string } => {
        const today = getTodayDateString();
        if (mode === 'today') return { start: today, end: today, label: `Today (${formatDate(today)})` };
        if (mode === 'range') return { start: range.start, end: range.end, label: `${formatDate(range.start)} to ${formatDate(range.end)}` };
        if (mode === 'weekly' && week) {
            const [y, w] = week.split('-W');
            const simple = new Date(parseInt(y), 0, 1 + (parseInt(w) - 1) * 7);
            const weekStart = new Date(simple);
            weekStart.setDate(simple.getDate() - simple.getDay() + 1);
            const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
            return { start: toYYYYMMDD(weekStart), end: toYYYYMMDD(weekEnd), label: `Week ${w}, ${y}` };
        }
        if (mode === 'monthly' && month) {
            const [y, m] = month.split('-');
            const firstDay = new Date(parseInt(y), parseInt(m) - 1, 1);
            const lastDay = new Date(parseInt(y), parseInt(m), 0);
            return { start: toYYYYMMDD(firstDay), end: toYYYYMMDD(lastDay), label: firstDay.toLocaleString('default', { month: 'long', year: 'numeric' }) };
        }
        return { start: today, end: today, label: 'Period' };
    };

    const handleDailyExport = async (format: 'xlsx' | 'pdf') => {
        const { start, end, label } = getDatesForExport();
        setIsExporting(format);
        await new Promise(r => setTimeout(r, 600));

        try {
            const dailyData = [];
            let curr = new Date(start); const stop = new Date(end);
            while (curr <= stop) {
                const dateStr = toYYYYMMDD(new Date(curr));
                const total = allProjectExpenses.filter(e => e.date.split('T')[0] === dateStr).reduce((s, i) => s + i.amount, 0);
                dailyData.push({ date: dateStr, total });
                curr.setDate(curr.getDate() + 1);
            }
            const sumTotal = dailyData.reduce((s, i) => s + i.total, 0);
            const headers = ['Date', 'Total Expenses (Rs)'];
            const dataRows = dailyData.map(i => [formatDate(i.date), i.total]);
            const fileName = `Daily_Summary_${project.name.replace(/ /g, '_')}_${start}_${end}`;

            if (format === 'xlsx') exportToXlsx('Daily Summary', headers, [...dataRows, ['', ''], ['TOTAL', sumTotal]], `${fileName}.xlsx`);
            else exportToPdf('Daily Expense Summary', headers, dataRows, `${fileName}.pdf`, [{label: "Project", value: project.name}, {label: "Period", value: label}, {label: "Total", value: formatCurrency(sumTotal)}]);
            toast('Daily Summary Exported', 'success');
        } catch (e) { toast('Export failed', 'error'); } finally { setIsExporting(null); }
    };

    const cardClasses = "bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm";
    const primaryBtn = "flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold uppercase text-xs tracking-wider text-white transition-all active:scale-[0.98] disabled:opacity-50 shadow-sm";
    const inputClasses = "w-full text-sm font-semibold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 focus:ring-2 focus:ring-gov-orange/20 outline-none transition-all";

    return (
        <div className="max-w-5xl mx-auto space-y-6 py-6 pb-24 px-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Column: Executive Audit */}
                <div className="lg:col-span-5 space-y-6">
                    <div className={cardClasses}>
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-orange-50 dark:bg-orange-900/20 text-gov-orange rounded-xl">
                                <SummaryIcon />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white uppercase tracking-tight">Executive Audit</h2>
                                <p className="text-xs text-gray-500 font-medium">Full estimate vs. actual spend report.</p>
                            </div>
                        </div>
                        
                        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-800 mb-6">
                            <div className="space-y-3">
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500 font-bold uppercase">Total Estimate</span>
                                    <span className="font-mono font-bold text-gray-900 dark:text-white">{formatCurrency(projectSummary.estimate)}</span>
                                </div>
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500 font-bold uppercase">Total Expenses</span>
                                    <span className="font-mono font-bold text-red-600 dark:text-red-400">{formatCurrency(projectSummary.totalExpenses)}</span>
                                </div>
                                <div className="h-px bg-gray-200 dark:bg-gray-700 my-1"></div>
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500 font-bold uppercase">Net Profit/Loss</span>
                                    <span className={`font-mono font-bold ${projectSummary.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {formatCurrency(projectSummary.profit)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <button 
                            onClick={() => setIsSummaryModalOpen(true)}
                            className={`${primaryBtn} bg-gov-black dark:bg-white dark:text-gov-black hover:opacity-90`}
                        >
                            <SummaryIcon />
                            Generate Full Audit
                        </button>
                    </div>

                    <div className="p-6 bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl">
                        <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-300 mb-2 uppercase tracking-wider">Quick Note</h4>
                        <p className="text-xs text-indigo-700 dark:text-indigo-400 leading-relaxed font-medium">
                            Executive reports include all ledger entries, material purchases, plant logs, vehicle logs, and commissions aggregated for the entire project lifecycle.
                        </p>
                    </div>
                </div>

                {/* Right Column: Period Statement */}
                <div className="lg:col-span-7">
                    <div className={cardClasses}>
                        <div className="flex items-center gap-4 mb-8">
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl">
                                <DailyIcon />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white uppercase tracking-tight">Period Statement</h2>
                                <p className="text-xs text-gray-500 font-medium">Custom date range expenditure summary.</p>
                            </div>
                        </div>

                        <div className="space-y-8">
                            {/* Mode Selector */}
                            <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
                                {['today', 'range', 'weekly', 'monthly'].map(m => (
                                    <button 
                                        key={m}
                                        onClick={() => setMode(m as any)}
                                        className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${mode === m ? 'bg-white dark:bg-gray-700 text-gov-orange shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>

                            {/* Date Pickers */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                                {mode === 'today' && (
                                    <div className="col-span-2 py-4 text-center bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                                        <p className="text-sm font-bold text-gov-orange uppercase tracking-widest">{formatDate(getTodayDateString())}</p>
                                    </div>
                                )}
                                {mode === 'range' && (
                                    <>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Start Date</label>
                                            <input type="date" value={range.start} onChange={e => setRange(p => ({...p, start: e.target.value}))} className={inputClasses} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">End Date</label>
                                            <input type="date" value={range.end} onChange={e => setRange(p => ({...p, end: e.target.value}))} className={inputClasses} />
                                        </div>
                                    </>
                                )}
                                {mode === 'weekly' && (
                                    <div className="col-span-2 space-y-1.5">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Select Week</label>
                                        <input type="week" value={week} onChange={e => setWeek(e.target.value)} className={inputClasses} />
                                    </div>
                                )}
                                {mode === 'monthly' && (
                                    <div className="col-span-2 space-y-1.5">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Select Month</label>
                                        <input type="month" value={month} onChange={e => setMonth(e.target.value)} className={inputClasses} />
                                    </div>
                                )}
                            </div>

                            {/* Export Actions */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                                <button 
                                    onClick={() => handleDailyExport('xlsx')} 
                                    disabled={!!isExporting} 
                                    className={`${primaryBtn} bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10`}
                                >
                                    {isExporting === 'xlsx' ? <Spinner className="w-4 h-4 text-white" /> : <ExcelIcon />}
                                    Excel (.xlsx)
                                </button>
                                <button 
                                    onClick={() => handleDailyExport('pdf')} 
                                    disabled={!!isExporting} 
                                    className={`${primaryBtn} bg-red-600 hover:bg-red-700 shadow-red-500/10`}
                                >
                                    {isExporting === 'pdf' ? <Spinner className="w-4 h-4 text-white" /> : <PdfIcon />}
                                    PDF (.pdf)
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {isSummaryModalOpen && (
                <ProjectSummaryExportModal
                    isOpen={isSummaryModalOpen}
                    onClose={() => setIsSummaryModalOpen(false)}
                    project={project}
                    allExpenses={allProjectExpenses}
                    summary={projectSummary}
                />
            )}
        </div>
    );
};