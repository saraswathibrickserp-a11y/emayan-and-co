import React, { useMemo } from 'react';
import { BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralExpenseCategoriesProps {
    flyashCategories: string[];
    paverCategories: string[];
    contractLedgerCategories: string[];
    contractOtherCategories: string[];
}

const businessColors: Record<BusinessType, string> = {
    flyash: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    paver: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    contract: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
};

interface CategoryInfo {
    name: string;
    businesses: BusinessType[];
    source: string;
}

export const GeneralExpenseCategories: React.FC<GeneralExpenseCategoriesProps> = ({
    flyashCategories,
    paverCategories,
    contractLedgerCategories,
    contractOtherCategories
}) => {
    const allCategories = useMemo(() => {
        const categoryMap = new Map<string, CategoryInfo>();

        flyashCategories.forEach(cat => {
            const existing = categoryMap.get(cat);
            if (existing) {
                if (!existing.businesses.includes('flyash')) existing.businesses.push('flyash');
            } else {
                categoryMap.set(cat, { name: cat, businesses: ['flyash'], source: 'Expense' });
            }
        });

        paverCategories.forEach(cat => {
            const existing = categoryMap.get(cat);
            if (existing) {
                if (!existing.businesses.includes('paver')) existing.businesses.push('paver');
            } else {
                categoryMap.set(cat, { name: cat, businesses: ['paver'], source: 'Expense' });
            }
        });

        contractLedgerCategories.forEach(cat => {
            const existing = categoryMap.get(cat);
            if (existing) {
                if (!existing.businesses.includes('contract')) existing.businesses.push('contract');
            } else {
                categoryMap.set(cat, { name: cat, businesses: ['contract'], source: 'Ledger' });
            }
        });

        contractOtherCategories.forEach(cat => {
            const existing = categoryMap.get(cat);
            if (existing) {
                if (!existing.businesses.includes('contract')) existing.businesses.push('contract');
            } else {
                categoryMap.set(cat, { name: cat, businesses: ['contract'], source: 'Other' });
            }
        });

        return Array.from(categoryMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    }, [flyashCategories, paverCategories, contractLedgerCategories, contractOtherCategories]);

    const sharedCategories = useMemo(() => allCategories.filter(c => c.businesses.length > 1), [allCategories]);
    const uniqueCategories = useMemo(() => allCategories.filter(c => c.businesses.length === 1), [allCategories]);

    return (
        <div className="space-y-6">
            {/* Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">Total Categories</p>
                    <p className="text-2xl font-bold text-text-primary dark:text-dark-text-primary mt-1">{allCategories.length}</p>
                </div>
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">Shared</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{sharedCategories.length}</p>
                </div>
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">FlyAsh Only</p>
                    <p className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">{uniqueCategories.filter(c => c.businesses[0] === 'flyash').length}</p>
                </div>
                <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">Contract Only</p>
                    <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">{uniqueCategories.filter(c => c.businesses[0] === 'contract').length}</p>
                </div>
            </div>

            {/* Shared Categories */}
            {sharedCategories.length > 0 && (
                <div>
                    <h3 className="text-sm font-bold text-text-primary dark:text-dark-text-primary mb-3 uppercase tracking-wider">Shared Categories</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {sharedCategories.map((cat) => (
                            <Card key={cat.name} title={cat.name}>
                                <div className="flex gap-2 flex-wrap">
                                    {cat.businesses.map(b => (
                                        <span key={b} className={`text-xs px-2 py-1 rounded-full font-medium ${businessColors[b]}`}>
                                            {b.toUpperCase()}
                                        </span>
                                    ))}
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            )}

            {/* All Categories */}
            <div>
                <h3 className="text-sm font-bold text-text-primary dark:text-dark-text-primary mb-3 uppercase tracking-wider">All Categories</h3>
                {allCategories.length === 0 ? (
                    <Card title="Expense Categories">
                        <p className="text-text-secondary dark:text-dark-text-secondary text-center py-6 text-sm">
                            No expense categories configured
                        </p>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {allCategories.map((cat) => (
                            <Card key={cat.name} title={cat.name}>
                                <div className="flex gap-2 flex-wrap items-center">
                                    {cat.businesses.map(b => (
                                        <span key={b} className={`text-xs px-2 py-1 rounded-full font-medium ${businessColors[b]}`}>
                                            {b.toUpperCase()}
                                        </span>
                                    ))}
                                    <span className="text-xs text-text-muted dark:text-dark-text-inactive ml-auto">{cat.source}</span>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
