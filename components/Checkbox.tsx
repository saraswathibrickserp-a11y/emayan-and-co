import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    indeterminate?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
    ({ indeterminate, className = '', ...props }, forwardedRef) => {
        const localRef = useRef<HTMLInputElement>(null!);

        // Combine forwardedRef and localRef to allow parent components to access the input element
        useImperativeHandle(forwardedRef, () => localRef.current);

        useEffect(() => {
            if (typeof indeterminate === 'boolean' && localRef.current) {
                localRef.current.indeterminate = indeterminate;
            }
        }, [indeterminate]);

        return (
            <div className="relative flex items-center justify-center w-5 h-5">
                <input
                    type="checkbox"
                    ref={localRef}
                    className={`peer absolute h-5 w-5 cursor-pointer appearance-none rounded-md
                                bg-white dark:bg-dark-content-area/50
                                border border-border dark:border-dark-border
                                transition-all duration-200
                                hover:border-primary dark:hover:border-dark-primary
                                checked:bg-primary dark:checked:bg-dark-primary
                                checked:border-primary dark:checked:border-dark-primary
                                indeterminate:bg-primary dark:indeterminate:bg-dark-primary
                                indeterminate:border-primary dark:indeterminate:border-dark-primary
                                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 dark:focus:ring-offset-dark-card
                                disabled:cursor-not-allowed disabled:opacity-50
                                ${className}`}
                    {...props}
                />
                {/* Checkmark Icon: Fades in when checked */}
                <svg
                    className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                {/* Indeterminate Line: Fades in when indeterminate */}
                <div className="pointer-events-none absolute h-1 w-2.5 rounded-full bg-white opacity-0 transition-opacity peer-indeterminate:opacity-100"></div>
            </div>
        );
    }
);
