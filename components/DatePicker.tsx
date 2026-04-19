

import React from 'react';

interface DatePickerProps {
    value: string; // YYYY-MM-DD
    onChange: (date: string) => void;
    label: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, label }) => {
    
    const inputClasses = "block w-full px-3 py-2 h-11 md:h-auto bg-background dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-dark-primary focus:border-transparent transition-all text-base md:text-sm";

    return (
        <div>
            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">{label}</label>
            <input
                type="date"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={inputClasses}
                aria-label={label}
            />
        </div>
    );
};