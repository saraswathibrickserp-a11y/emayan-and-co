import React from 'react';
import { motion } from 'framer-motion';

interface InfoCardProps {
    title: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    delay?: number;
}

export const InfoCard: React.FC<InfoCardProps> = ({ title, icon, children, className = '', delay = 0.1 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className={`bg-white/50 dark:bg-black/20 backdrop-blur-sm border border-border dark:border-dark-border/50 rounded-xl p-4 shadow-lg ${className}`}
        >
            <div className="flex items-center gap-2 mb-2">
                {icon && <div className="text-primary dark:text-dark-primary">{icon}</div>}
                <h3 className="text-xs font-semibold text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">{title}</h3>
            </div>
            <div className="text-text-primary dark:text-dark-text-primary">
                {children}
            </div>
        </motion.div>
    );
};
