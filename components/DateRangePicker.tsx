import React from 'react';
import { DatePicker } from './DatePicker';
import { DateRange } from '../types';

interface DateRangePickerProps {
    value: DateRange;
    onChange: (range: DateRange) => void;
    label: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({ value, onChange, label }) => {
    return (
        <div>
            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary mb-1.5">{label}</label>
            {/* FIX: Changed to flex-col on mobile, flex-row on sm+ breakpoints for better responsiveness */}
            <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                    <DatePicker 
                        label="From"
                        value={value.start}
                        onChange={(start) => onChange({ ...value, start })}
                    />
                </div>
                <div className="flex-1">
                    <DatePicker 
                        label="To"
                        value={value.end}
                        onChange={(end) => onChange({ ...value, end })}
                    />
                </div>
            </div>
        </div>
    );
};