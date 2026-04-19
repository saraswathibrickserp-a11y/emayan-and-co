import React from 'react';
import { motion } from 'framer-motion';
import { useCountUp } from '../../../hooks/useCountUp';
import { formatCurrency } from '../../utils/formatters';

interface ReportKPICardProps {
    title: string;
    value: number;
    accent: 'positive' | 'negative' | 'neutral';
    onClick: () => void;
}

export const ReportKPICard: React.FC<ReportKPICardProps> = ({ title, value, accent, onClick }) => {
    const animatedValue = useCountUp(value, 1000);

    const colorClasses = {
        positive: 'text-gov-success',
        negative: 'text-gov-danger',
        neutral: 'text-gov-black dark:text-white',
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            onClick={onClick}
            className="p-4 bg-white dark:bg-gov-black/50 rounded-xl border border-gray-200 dark:border-gray-800 shadow-md cursor-pointer hover:border-gov-orange dark:hover:border-gov-orange transition-colors"
        >
            <h3 className="text-sm font-medium text-gov-grey dark:text-gray-400">{title}</h3>
            <p className={`text-2xl font-bold font-mono mt-1 ${colorClasses[accent]}`}>
                {formatCurrency(animatedValue)}
            </p>
        </motion.div>
    );
};