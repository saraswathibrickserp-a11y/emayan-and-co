
import React from 'react';
import { motion } from 'framer-motion';
import { formatCurrency as formatCurrencyUtil } from '../utils/formatters';

interface BudgetSliderProps {
    totalEstimate: number;
    totalExpenses: number;
    remainingBalance: number;
}

export const BudgetSlider: React.FC<BudgetSliderProps> = ({ totalEstimate, totalExpenses, remainingBalance }) => {
    const safeEstimate = totalEstimate > 0 ? totalEstimate : 1;
    // Visual width capped at 100%, logic handles >100% for display text
    const percentageUsed = Math.min((totalExpenses / safeEstimate) * 100, 100);
    const rawPercentage = (totalExpenses / safeEstimate) * 100;

    const formatRs = (val: number) => {
        // Remove symbol, keep commas/decimals
        const formatted = formatCurrencyUtil(val).replace(/[^0-9.,]/g, '').trim();
        return `Rs ${formatted}`;
    };

    let barGradient = "from-orange-400 to-orange-600"; // Default Orange
    let alertText = "";
    let alertClass = "text-gov-grey dark:text-gray-400";

    if (totalExpenses > totalEstimate) {
        barGradient = "from-red-500 to-red-700";
        alertText = "⚠ Budget exceeded!";
        alertClass = "text-red-600 dark:text-red-400 font-bold";
    } else if (remainingBalance < (totalEstimate * 0.15)) {
        barGradient = "from-amber-400 to-amber-600";
        alertText = "⚠ Low remaining budget";
        alertClass = "text-amber-600 dark:text-amber-400 font-bold";
    }

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full bg-white dark:bg-dark-card p-8 sm:p-12 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm relative group overflow-visible flex flex-col justify-center h-full"
        >
            {/* Header */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-10">
                <div className="flex flex-col items-start">
                    <h3 className="text-xs sm:text-sm font-black text-gray-400 uppercase tracking-widest mb-3">Utilization</h3>
                    <div className="flex items-baseline gap-2">
                         <span className="text-5xl sm:text-6xl font-black font-mono text-gov-black dark:text-white leading-none">{rawPercentage.toFixed(1)}%</span>
                    </div>
                    <span className={`text-xs sm:text-sm font-bold mt-3 uppercase tracking-wider ${alertClass}`}>{alertText || "of total budget"}</span>
                </div>
                <div className="flex flex-col sm:items-start">
                     <p className="text-xs sm:text-sm font-black text-gray-400 uppercase tracking-widest mb-3">Total Spent</p>
                     <p className={`text-3xl sm:text-4xl font-mono font-black leading-none ${totalExpenses > totalEstimate ? 'text-red-600 dark:text-red-400' : 'text-gov-black dark:text-white'}`}>{formatRs(totalExpenses)}</p>
                </div>
                 <div className="flex flex-col sm:items-start">
                     <p className="text-xs sm:text-sm font-black text-gray-400 uppercase tracking-widest mb-3">Total Estimate</p>
                     <p className="text-3xl sm:text-4xl font-mono font-black text-gov-black dark:text-white leading-none">{formatRs(totalEstimate)}</p>
                </div>
            </div>

            {/* Slider Track */}
            <div className="relative h-8 sm:h-10 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
                <motion.div 
                    className={`h-full rounded-full bg-gradient-to-r ${barGradient} relative`}
                    initial={{ width: 0 }}
                    animate={{ width: `${percentageUsed}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                >
                     {/* Shimmer Overlay */}
                     <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent w-full h-full -translate-x-full animate-shimmer" />
                </motion.div>
            </div>
            
            {/* Dynamic Style for Shimmer */}
            <style>{`
                @keyframes shimmer {
                    100% { transform: translateX(100%); }
                }
                .animate-shimmer {
                    animation: shimmer 2s infinite;
                }
            `}</style>

            {/* Axis Labels (Simplified) */}
            <div className="flex justify-between text-sm sm:text-base font-bold text-gray-400 mt-4 select-none">
                <span>0%</span>
                <span>100%</span>
            </div>
            
            {/* Footer: Remaining */}
            <div className="mt-8 pt-8 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
                <p className="text-base sm:text-lg text-gray-400 font-black uppercase tracking-widest">Remaining Balance</p>
                <p className={`text-4xl sm:text-5xl font-mono font-black ${remainingBalance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatRs(remainingBalance)}
                </p>
            </div>

             {/* Hover Tooltip */}
            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 bg-gov-black dark:bg-white text-white dark:text-gov-black text-xs p-3 rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <span className="text-gray-400 dark:text-gray-500 font-bold">Estimate:</span> <span className="font-mono font-black text-right">{formatRs(totalEstimate)}</span>
                    <span className="text-gray-400 dark:text-gray-500 font-bold">Spent:</span> <span className="font-mono font-black text-right">{formatRs(totalExpenses)}</span>
                    <span className="text-gray-400 dark:text-gray-500 font-bold">Remaining:</span> <span className="font-mono font-black text-right">{formatRs(remainingBalance)}</span>
                    <span className="text-gray-400 dark:text-gray-500 font-bold">Status:</span> <span className="font-bold text-right">{totalExpenses > totalEstimate ? 'Over Budget' : 'Within Budget'}</span>
                </div>
                {/* Arrow */}
                <div className="absolute bottom-[-4px] left-1/2 -translate-x-1/2 w-2 h-2 bg-gov-black dark:bg-white rotate-45"></div>
            </div>
        </motion.div>
    );
};
