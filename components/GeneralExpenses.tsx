import React, { useState, useMemo } from 'react';
import { AggregatedExpense, BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralExpensesProps {
    expenses: AggregatedExpense[];
}

export const GeneralExpenses: React.FC<GeneralExpensesProps> = ({ expenses }) => {
    const [filterBusiness, setFilterBusiness] = useState<BusinessType | 'all'>('all');

    const filtered = useMemo(() => {
        return filterBusiness === 'all' ? expenses : expenses.filter(e => e.business === filterBusiness);
    }, [expenses, filterBusiness]);

    const totalAmount = useMemo(() => {
        return filtered.reduce((sum, e) => sum + e.amount, 0);
    }, [filtered]);

    const businessColors: Record<BusinessType, string> = {
        flyash: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
        paver: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
        contract: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
    };

    return (
        <div className="space-y-4">
            {/* Controls */}
            <div className="flex gap-3 items-end">
                <select
                    value={filterBusiness}
                    onChange={(e) => setFilterBusiness(e.target.value as BusinessType | 'all')}
                    className="flex-1 px-3 py-2 text-sm bg-input-bg dark:bg-dark-input-bg border border-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                >
                    <option value="all">All Businesses</option>
                    <option value="flyash">FlyAsh</option>
                    <option value="paver">Paver</option>
                    <option value="contract">Contract</option>
                </select>
                {filtered.length > 0 && (
                    <Card title="">
                        <p className="text-lg font-bold text-text-primary dark:text-dark-text-primary">
                            ₹{(totalAmount / 100000).toFixed(1)}L
                        </p>
                    </Card>
                )}
            </div>

            {/* List */}
            {filtered.length === 0 ? (
                <Card title="Expenses">
                    <p className="text-text-secondary dark:text-dark-text-secondary text-center py-6 text-sm">
                        No expenses found
                    </p>
                </Card>
            ) : (
                <div className="space-y-2">
                    {filtered.map((expense) => (
                        <Card key={expense.id} title={expense.category}>
                            <div className="flex items-center justify-between gap-4">
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm text-text-secondary dark:text-dark-text-secondary">
                                        {new Date(expense.date).toLocaleDateString()}
                                    </p>
                                    <span className={`inline-block text-xs px-2 py-1 rounded-full font-medium ${businessColors[expense.business]}`}>
                                        {expense.business.toUpperCase()}
                                    </span>
                                </div>
                                <p className="text-lg font-semibold text-text-primary dark:text-dark-text-primary">
                                    ₹{(expense.amount / 1000).toFixed(0)}K
                                </p>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};