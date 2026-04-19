import React, { useState, useMemo } from 'react';
import { AggregatedWorker, BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralWorkersProps {
    workers: AggregatedWorker[];
}

export const GeneralWorkers: React.FC<GeneralWorkersProps> = ({ workers }) => {
    const [filterBusiness, setFilterBusiness] = useState<BusinessType | 'all'>('all');

    const filtered = useMemo(() => {
        return filterBusiness === 'all' ? workers : workers.filter(w => w.business === filterBusiness);
    }, [workers, filterBusiness]);

    const businessColors: Record<BusinessType, string> = {
        flyash: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
        paver: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
        contract: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
    };

    return (
        <div className="space-y-4">
            {/* Filter */}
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

            {/* List */}
            {filtered.length === 0 ? (
                <Card title="Workers">
                    <p className="text-text-secondary dark:text-dark-text-secondary text-center py-6 text-sm">
                        No workers found
                    </p>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filtered.map((worker) => (
                        <Card key={worker.id} title={(worker.data as any).name || 'Unknown'}>
                            <div className="space-y-2 text-sm">
                                <span className={`inline-block text-xs px-2 py-1 rounded-full font-medium ${businessColors[worker.business]}`}>
                                    {worker.business.toUpperCase()}
                                </span>
                                {(worker.data as any).workerId && <p className="text-text-secondary dark:text-dark-text-secondary">ID: {(worker.data as any).workerId}</p>}
                                {(worker.data as any).dailyWage && <p className="text-text-secondary dark:text-dark-text-secondary">Wage: ₹{(worker.data as any).dailyWage}</p>}
                                {(worker.data as any).status && <p className="text-text-secondary dark:text-dark-text-secondary">Status: {(worker.data as any).status}</p>}
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};