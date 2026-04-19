import React from 'react';
import { motion } from 'framer-motion';

interface ProgressBarProps {
    value: number; // A percentage from 0 to 100
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ value }) => {
    const clampedValue = Math.max(0, Math.min(100, value));

    return (
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
            <motion.div
                className="bg-gov-orange h-2.5 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${clampedValue}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
            />
        </div>
    );
};