import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import { DateRangePicker } from "./DateRangePicker";
import { ExportDropdown } from "./ExportDropdown";
import { AppStateHook, AttendanceRecord, DateRange } from "../types";
import { exportToCsv, exportToPdf, exportToXlsx } from "../utils/exporters";
import { toast } from "../utils/toast";
import { formatCurrency, formatNumber, formatDate, toYYYYMMDD } from '../utils/formatters';
import { calculateComparisonSummary, ComparisonSummary } from "../utils/comparisonCalculations";
import { Spinner } from "./Spinner";

interface CompareData {
    period1: ComparisonSummary & { attendance: number };
    period2: ComparisonSummary & { attendance: number };
}

export const DashboardCompare: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
  const { state } = appState;
  
  // Guard against null state
  if (!state) {
    return <Spinner />;
  }
  
  const { attendanceRecords = [] } = state || {};

  const [period1, setPeriod1] = useState<DateRange>({ start: "", end: "" });
  const [period2, setPeriod2] = useState<DateRange>({ start: "", end: "" });
  const [data, setData] = useState<CompareData | null>(null);

  const handleCompare = () => {
    if (!period1.start || !period1.end || !period2.start || !period2.end) {
      toast("Please select both periods.", "warning");
      return;
    }
    
    if (period1.end >= period2.start && period1.start <= period2.end) {
        toast("Overlapping date ranges may cause duplication in summaries.", "warning");
    }

    const summary1 = calculateComparisonSummary(state, period1);
    const summary2 = calculateComparisonSummary(state, period2);

    const calculateAttendance = (records: AttendanceRecord[], range: DateRange) => {
      return records
        .filter((item) => item.date >= range.start && item.date <= range.end)
        .reduce((sum, item) => {
          if (item.status === "Present" || item.status === "Load") return sum + 1;
          if (item.status === "Half Day") return sum + 0.5;
          return sum;
        }, 0);
    };

    setData({
        period1: { ...summary1, attendance: calculateAttendance(attendanceRecords, period1) },
        period2: { ...summary2, attendance: calculateAttendance(attendanceRecords, period2) }
    });
  };

  const applyPresetDates = (preset: 'week' | 'month' | 'quarter' | 'year') => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);

    let p1: DateRange = { start: "", end: "" };
    let p2: DateRange = { start: "", end: "" };

    const getMonday = (d: Date) => {
      const dt = new Date(d);
      const day = dt.getDay();
      const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(dt.setDate(diff));
    };

    if (preset === 'week') {
      const thisMon = getMonday(today);
      const lastMon = new Date(thisMon);
      lastMon.setDate(thisMon.getDate() - 7);
      const lastSun = new Date(thisMon);
      lastSun.setDate(thisMon.getDate() - 1);

      p1 = { start: toYYYYMMDD(thisMon), end: toYYYYMMDD(today) };
      p2 = { start: toYYYYMMDD(lastMon), end: toYYYYMMDD(lastSun) };
    } else if (preset === 'month') {
      const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

      p1 = { start: toYYYYMMDD(thisMonthStart), end: toYYYYMMDD(today) };
      p2 = { start: toYYYYMMDD(lastMonthStart), end: toYYYYMMDD(lastMonthEnd) };
    } else if (preset === 'quarter') {
      const q = Math.floor(today.getMonth() / 3);
      const thisQStart = new Date(today.getFullYear(), q * 3, 1);
      
      const prevQDate = new Date(today.getFullYear(), (q * 3) - 1, 1);
      const pq = Math.floor(prevQDate.getMonth() / 3);
      const prevQStart = new Date(prevQDate.getFullYear(), pq * 3, 1);
      const prevQEnd = new Date(prevQDate.getFullYear(), (pq + 1) * 3, 0);

      p1 = { start: toYYYYMMDD(thisQStart), end: toYYYYMMDD(today) };
      p2 = { start: toYYYYMMDD(prevQStart), end: toYYYYMMDD(prevQEnd) };
    } else if (preset === 'year') {
      const thisYearStart = new Date(today.getFullYear(), 0, 1);
      const lastYearStart = new Date(today.getFullYear() - 1, 0, 1);
      const lastYearEnd = new Date(today.getFullYear() - 1, 11, 31);

      p1 = { start: toYYYYMMDD(thisYearStart), end: toYYYYMMDD(today) };
      p2 = { start: toYYYYMMDD(lastYearStart), end: toYYYYMMDD(lastYearEnd) };
    }

    setPeriod1(p1);
    setPeriod2(p2);
    toast("Dates auto-filled. Click 'Run Compare' to update stats.", "info");
  };

  const compareValue = (a: number, b: number) => {
    const diff = b - a;
    const percent = a !== 0 ? ((diff / a) * 100).toFixed(2) : b !== 0 ? "∞" : "0.00";
    const status = diff > 0 ? "up" : diff < 0 ? "down" : "neutral";
    return { diff, percent, status };
  };
  
  const metrics = data ? [
        { label: "Sales", a: data.period1.pnl.totalRevenue, b: data.period2.pnl.totalRevenue, icon: "💰", type: 'currency' },
        { label: "Expenses", a: data.period1.pnl.totalExpenses, b: data.period2.pnl.totalExpenses, icon: "🧾", type: 'currency' },
        { label: "Net Profit", a: data.period1.pnl.netProfit, b: data.period2.pnl.netProfit, icon: "📈", type: 'currency' },
        { label: "Production", a: data.period1.production.bricksProduced, b: data.period2.production.bricksProduced, icon: "🏗️", type: 'number' },
        { label: "Mat. Cost/U", a: data.period1.production.avgMaterialCostPerBrick, b: data.period2.production.avgMaterialCostPerBrick, icon: "🧱", type: 'currency' },
      ] : [];

  const handleExport = (format: 'xlsx' | 'csv' | 'pdf') => {
    if (!data) {
        toast("No data to export.", "warning");
        return;
    }
    const headers = ["Metric", "Period 1", "Period 2", "Change (Absolute)", "Change (%)"];
    const exportData = metrics.map((m) => {
        const { diff, percent } = compareValue(Number(m.a), Number(m.b));
        return [m.label, m.a, m.b, diff, `${percent}%`];
    });
    
    const fileName = "Period_Comparison_Report";

    if (format === 'xlsx') {
        exportToXlsx("Period Comparison", headers, exportData, `${fileName}.xlsx`);
    } else if (format === 'csv') {
        exportToCsv(`${fileName}.csv`, headers, exportData);
    } else if (format === 'pdf') {
        exportToPdf("Period Comparison", headers, exportData, `${fileName}.pdf`, state.settings.companyProfile, []);
    }
    toast(`Exported as ${format.toUpperCase()}!`, 'success');
  };

  const formatValue = (val: number, type: 'currency' | 'number') => {
    return type === 'currency' 
        ? formatCurrency(val) 
        : formatNumber(val, 0);
  }

  const presetButtonClasses = "px-4 py-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest border border-border dark:border-dark-border rounded-xl bg-white dark:bg-dark-content-area text-text-secondary dark:text-dark-text-secondary hover:bg-primary/10 hover:border-primary/50 hover:text-primary transition-all whitespace-nowrap shadow-sm flex-shrink-0";

  return (
    <div className="flex flex-col w-full p-5 md:p-8 bg-white dark:bg-dark-card rounded-3xl shadow-sm text-gray-900 dark:text-dark-text-primary border border-border dark:border-dark-border">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-text-primary dark:text-dark-primary uppercase tracking-widest">
            Period Performance
          </h1>
          <p className="text-xs text-text-muted dark:text-dark-text-secondary font-bold uppercase tracking-[0.2em] mt-1">Comparative Analytics</p>
        </div>
        {data && (
            <div className="flex-shrink-0">
                <ExportDropdown onExportExcel={() => handleExport('xlsx')} onExportCSV={() => handleExport('csv')} onExportPDF={() => handleExport('pdf')} />
            </div>
        )}
      </div>

      {/* Quick Compare Section */}
      <div className="mb-8 p-6 bg-[#F8FAFC] dark:bg-dark-content-area/20 border border-border dark:border-dark-border rounded-3xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]"></div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted dark:text-dark-text-secondary">Quick Compare Presets</span>
        </div>
        
        <div className="flex flex-row overflow-x-auto sm:flex-wrap gap-3 pb-2 sm:pb-0 no-scrollbar snap-x">
          <button onClick={() => applyPresetDates('week')} className={`${presetButtonClasses} snap-start`}>
            This Week vs Last Week
          </button>
          <button onClick={() => applyPresetDates('month')} className={`${presetButtonClasses} snap-start`}>
            This Month vs Last Month
          </button>
          <button onClick={() => applyPresetDates('quarter')} className={`${presetButtonClasses} snap-start`}>
            This Quarter vs Last Quarter
          </button>
          <button onClick={() => applyPresetDates('year')} className={`${presetButtonClasses} snap-start`}>
            This Year vs Last Year
          </button>
        </div>
        
        <p className="text-[10px] text-text-muted dark:text-dark-text-secondary mt-4 italic font-bold uppercase tracking-widest opacity-60">
          📌 Click any option to auto-fill comparison dates
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="p-6 border border-border dark:border-dark-border rounded-3xl bg-white dark:bg-dark-content-area/50 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors"></div>
          <DateRangePicker label="Period 1" value={period1} onChange={setPeriod1} />
        </div>
        <div className="p-6 border border-border dark:border-dark-border rounded-3xl bg-white dark:bg-dark-content-area/50 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors"></div>
          <DateRangePicker label="Period 2" value={period2} onChange={setPeriod2} />
        </div>
      </div>

      <div className="flex justify-center mb-12">
        <button
          onClick={handleCompare}
          className="w-full sm:w-auto px-16 py-4 bg-primary hover:bg-primary-hover text-white font-bold uppercase tracking-widest rounded-2xl transition-all shadow-xl hover:shadow-primary/20 active:scale-95 h-16 text-sm"
        >
          Run Comparison
        </button>
      </div>

      {data ? (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          {metrics.map((m, idx) => {
            const { percent, status } = compareValue(Number(m.a), Number(m.b));
            const numericPercent = percent === "∞" ? 100 : Math.min(Math.abs(Number(percent)), 100);
            
            let cardClasses = "bg-white border-border dark:bg-dark-card dark:border-dark-border shadow-sm";
            let accentColor = "bg-gray-100 text-gray-600";
            let barColor = "#94a3b8";

            if (status === "up") {
              accentColor = "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
              barColor = "#10b981";
            } else if (status === "down") {
              accentColor = "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400";
              barColor = "#f43f5e";
            }

            return (
              <motion.div
                key={m.label}
                className={`border rounded-3xl p-6 flex flex-col justify-between transition-all hover:shadow-xl hover:border-primary/20 ${cardClasses}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                whileHover={{ y: -5 }}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className={`p-2.5 rounded-xl bg-opacity-10 ${status === 'up' ? 'bg-emerald-500 text-emerald-600' : status === 'down' ? 'bg-rose-500 text-rose-600' : 'bg-gray-500 text-gray-600'}`}>
                    <span className="text-xl">{m.icon}</span>
                  </div>
                  <div
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border shadow-sm ${
                      status === "up"
                        ? "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-900/20"
                        : status === "down"
                        ? "text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-900/20"
                        : "text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/20"
                    }`}
                  >
                    {status === "up" ? "▲" : status === "down" ? "▼" : "—"} {percent}%
                  </div>
                </div>

                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted dark:text-dark-text-secondary mb-1.5">{m.label}</h3>
                  <div className="text-2xl font-bold font-mono text-text-primary dark:text-dark-text-primary tracking-tighter mb-1">
                    {formatValue(m.b, m.type as any)}
                  </div>
                  <div className="text-[10px] text-text-muted dark:text-dark-text-secondary font-bold uppercase tracking-widest mb-6 opacity-60">
                    Prev: {formatValue(m.a, m.type as any)}
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-widest text-text-muted">
                      <span>Variance</span>
                      <span>{percent}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 dark:bg-dark-border rounded-full overflow-hidden shadow-inner">
                      <motion.div
                        className="h-full rounded-full shadow-[0_0_10px_rgba(0,0,0,0.1)]"
                        initial={{ width: 0 }}
                        animate={{
                          width: `${numericPercent}%`,
                          backgroundColor: barColor,
                        }}
                        transition={{ duration: 1, delay: 0.5, ease: "circOut" }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <div className="py-24 text-center border-2 border-dashed border-border dark:border-dark-border rounded-3xl bg-gray-50/50 dark:bg-dark-content-area/10">
            <div className="w-20 h-20 bg-white dark:bg-dark-card rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-border dark:border-dark-border">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-text-muted opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-text-primary dark:text-dark-text-primary mb-2 uppercase tracking-widest">Ready for Analysis</h3>
            <p className="text-xs font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest max-w-xs mx-auto leading-relaxed">Select date ranges or use a preset above, then click Run Comparison to see your growth.</p>
        </div>
      )}
    </div>
  );
};