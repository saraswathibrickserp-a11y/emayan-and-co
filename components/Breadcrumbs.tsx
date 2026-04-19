
import React from 'react';
import { motion } from 'framer-motion';

export interface BreadcrumbItem {
    label: string;
    onClick?: () => void;
    isCurrent?: boolean;
}

interface BreadcrumbsProps {
    items: BreadcrumbItem[];
    site?: 'real_tech' | 'gov_site';
}

const Separator: React.FC = () => <span className="mx-2 text-gray-400 dark:text-gray-600">/</span>;

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items, site = 'real_tech' }) => {
    const currentItemClass = site === 'gov_site'
        ? 'text-gov-blue dark:text-gov-blue'
        : 'text-primary dark:text-dark-primary';

    return (
        <nav aria-label="Breadcrumb" className="px-4 md:px-6 lg:px-8 py-3 border-b border-border dark:border-dark-border shadow-sm bg-background dark:bg-dark-card/30">
            <ol className="flex items-center flex-wrap text-sm">
                {items.map((item, index) => (
                    <motion.li
                        key={index}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="flex items-center"
                    >
                        {index > 0 && <Separator />}
                        {item.isCurrent ? (
                            <span className={`flex items-center font-semibold ${currentItemClass}`} aria-current="page">
                                <span className="truncate max-w-[200px] sm:max-w-none">{item.label}</span>
                            </span>
                        ) : (
                            <button
                                onClick={item.onClick}
                                className="flex items-center text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary hover:underline transition-colors"
                            >
                                <span className="truncate max-w-[200px] sm:max-w-none">{item.label}</span>
                            </button>
                        )}
                    </motion.li>
                ))}
            </ol>
        </nav>
    );
};
