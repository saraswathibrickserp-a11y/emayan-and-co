
import React, { ReactNode } from 'react';

interface CardProps {
    title: string;
    children: ReactNode;
    actions?: ReactNode;
    className?: string;
    titleClassName?: string;
    contentClassName?: string;
}

export const Card: React.FC<CardProps> = ({ title, children, actions, className = '', titleClassName='', contentClassName='' }) => {
    return (
        <div className={`bg-card dark:bg-dark-card/80 dark:backdrop-blur-lg rounded-2xl shadow-main border border-border dark:border-dark-border transition-all hover:shadow-card-hover ${className}`}>
            <div className={`p-5 border-b border-border dark:border-dark-border flex justify-between items-center ${titleClassName}`}>
                <h2 className="text-lg font-display font-bold text-text-secondary dark:text-dark-text-primary">{title}</h2>
                {actions && <div className="flex items-center space-x-2">{actions}</div>}
            </div>
            <div className={`p-4 md:p-6 ${contentClassName}`}>
                {children}
            </div>
        </div>
    );
};