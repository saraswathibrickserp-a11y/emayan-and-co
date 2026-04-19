import React, { useState, useMemo } from 'react';
import { AggregatedTransportLog, BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralTransportProps {
    transportLogs: AggregatedTransportLog[];
}

const businessColors: Record<BusinessType, string> = {
    flyash: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    paver: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    contract: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
};

const formatCurrency = (val: number): string => {
    if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
    return `₹${val.toFixed(0)}`;
};

export const GeneralTransport: React.FC<GeneralTransportProps> = ({ transportLogs }) => {
    const [filterBusiness, setFilterBusiness] = useState<BusinessType | 'all'>('all');

    const filtered = useMemo(() => {
        const result = filterBusiness === 'all' ? transportLogs : transportLogs.filter(l => l.business === filterBusiness);
        return [...result].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transportLogs, filterBusiness]);

    const totalCost = useMemo(() => filtered.reduce((sum, l) => sum + l.totalCost, 0), [filtered]);
    const totalHours = useMemo(() => filtered.reduce((sum, l) => sum + (l.totalHours || 0), 0), [filtered]);

    return (
        <div className="space-y-4">
            {/* Filter + Summary */}
            <div className="flex gap-3 items-end flex-wrap">
                <select
                    value={filterBusiness}
                    onChange={(e) => setFilterBusiness(e.target.value as BusinessType | 'all')}
                    className="px-3 py-2 text-sm bg-input-bg dark:bg-dark-input-bg border border-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                >
                    <option value="all">All Businesses</option>
                    <option value="flyash">FlyAsh</option>
                    <option value="paver">Paver</option>
                    <option value="contract">Contract</option>
                </select>
            </div>

            {/* Summary Cards */}
            {filtered.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                        <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">Total Trips</p>
                        <p className="text-xl font-bold text-text-primary dark:text-dark-text-primary mt-1">{filtered.length}</p>
                    </div>
                    <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                        <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">Total Hours</p>
                        <p className="text-xl font-bold text-text-primary dark:text-dark-text-primary mt-1">{totalHours.toFixed(1)}</p>
                    </div>
                    <div className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                        <p className="text-xs text-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">Total Cost</p>
                        <p className="text-xl font-bold text-red-600 dark:text-red-400 mt-1">{formatCurrency(totalCost)}</p>
                    </div>
                </div>
            )}

            {/* Log List */}
            {filtered.length === 0 ? (
                <Card title="Transport & Logistics">
                    <p className="text-text-secondary dark:text-dark-text-secondary text-center py-8 text-sm">
                        No transport logs found. Vehicle usage logs will appear here.
                    </p>
                </Card>
            ) : (
                <div className="space-y-2">
                    {filtered.map((log) => (
                        <div key={log.id} className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border">
                            <div className="flex items-center justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-text-primary dark:text-dark-text-primary truncate">
                                        {log.vehicleName || 'Unknown Vehicle'}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${businessColors[log.business]}`}>
                                            {log.business.toUpperCase()}
                                        </span>
                                        <span className="text-xs text-text-muted dark:text-dark-text-inactive">
                                            {new Date(log.date).toLocaleDateString()}
                                        </span>
                                        {log.totalHours ? (
                                            <span className="text-xs text-text-secondary dark:text-dark-text-secondary">
                                                {log.totalHours}h
                                            </span>
                                        ) : null}
                                    </div>
                                    {log.notes && (
                                        <p className="text-xs text-text-secondary dark:text-dark-text-secondary mt-1 truncate">{log.notes}</p>
                                    )}
                                </div>
                                <p className="text-sm font-semibold text-text-primary dark:text-dark-text-primary whitespace-nowrap">
                                    {formatCurrency(log.totalCost)}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
