import React from 'react';
import { VendorPaymentSummary } from '../types-general';
import { Card } from './Card';

interface GeneralPaymentsSummaryProps {
    paymentSummaries: VendorPaymentSummary[];
}

export const GeneralPaymentsSummary: React.FC<GeneralPaymentsSummaryProps> = ({ paymentSummaries }) => {
    const totalPending = paymentSummaries.reduce((sum, s) => sum + s.totalPending, 0);
    const totalPaid = paymentSummaries.reduce((sum, s) => sum + s.totalPaid, 0);

    return (
        <div className="space-y-4">
            {/* Summary */}
            {totalPending > 0 || totalPaid > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                    <Card title="Pending">
                        <p className="text-2xl font-bold text-red-600 dark:text-red-400">₹{(totalPending / 100000).toFixed(1)}L</p>
                    </Card>
                    <Card title="Paid">
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">₹{(totalPaid / 100000).toFixed(1)}L</p>
                    </Card>
                </div>
            ) : null}

            {/* Vendor List */}
            {paymentSummaries.length === 0 ? (
                <Card title="Payments">
                    <p className="text-text-secondary dark:text-dark-text-secondary text-center py-6 text-sm">
                        No payment data found
                    </p>
                </Card>
            ) : (
                <div className="space-y-2">
                    {paymentSummaries.map((summary) => (
                        <Card key={summary.vendorId} title={summary.vendorName}>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-text-secondary dark:text-dark-text-secondary">Pending:</span>
                                    <span className="font-semibold text-red-600 dark:text-red-400">₹{(summary.totalPending / 1000).toFixed(0)}K</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-text-secondary dark:text-dark-text-secondary">Paid:</span>
                                    <span className="font-semibold text-green-600 dark:text-green-400">₹{(summary.totalPaid / 1000).toFixed(0)}K</span>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};