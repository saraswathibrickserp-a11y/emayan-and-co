import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { formatCurrency } from '../../utils/formatters';

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="p-3 bg-white/80 dark:bg-black/50 backdrop-blur-xl rounded-lg border border-gray-200 dark:border-gray-700 shadow-lg text-sm"
            >
                <p className="label font-bold mb-2">{label}</p>
                {payload.map((pld: any, index: number) => (
                    <div key={index} className="flex justify-between items-center gap-4" style={{ color: pld.color }}>
                        <span>{pld.name}:</span>
                        <span className="font-bold font-mono">{formatCurrency(pld.value)}</span>
                    </div>
                ))}
            </motion.div>
        );
    }
    return null;
};

export const IncomeExpenseChart: React.FC<{ data: any[], theme: 'light' | 'dark' }> = ({ data, theme }) => {
    const incomeColor = '#10b981'; // gov-success
    const expenseColor = '#ef4444'; // gov-danger
    const tickColor = theme === 'dark' ? '#9ca3af' : '#6b7280';
    const gridColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';

    return (
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <AreaChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <defs>
                        <linearGradient id="gradientIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={incomeColor} stopOpacity={0.4} />
                            <stop offset="95%" stopColor={incomeColor} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradientExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={expenseColor} stopOpacity={0.4} />
                            <stop offset="95%" stopColor={expenseColor} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(val) => new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(val)} tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: '10px' }} />
                    <Area type="monotone" dataKey="income" name="Income" stroke={incomeColor} strokeWidth={2} fill="url(#gradientIncome)" />
                    <Area type="monotone" dataKey="expenses" name="Expenses" stroke={expenseColor} strokeWidth={2} fill="url(#gradientExpense)" />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};