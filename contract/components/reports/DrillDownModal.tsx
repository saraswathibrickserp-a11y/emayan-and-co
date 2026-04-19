import React from 'react';
import { Modal } from '../../../components/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';

export interface DrillDownData {
    title: string;
    data: { date: string, description: string, amount: number }[];
}

interface DrillDownModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    data: { date: string, description: string, amount: number }[];
}

export const DrillDownModal: React.FC<DrillDownModalProps> = ({ isOpen, onClose, title, data }) => {
    const total = data.reduce((sum, item) => sum + item.amount, 0);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            size="3xl"
            footer={<button onClick={onClose} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg">Close</button>}
        >
            <div className="max-h-[60vh] overflow-y-auto -m-4">
                <table className="w-full text-sm text-left">
                    <thead className="sticky top-0 bg-gov-surface/80 dark:bg-black/80 backdrop-blur-sm text-xs text-gov-grey dark:text-gray-400 uppercase">
                        <tr>
                            <th className="p-4 font-semibold">Date</th>
                            <th className="p-4 font-semibold">Description</th>
                            <th className="p-4 font-semibold text-right">Amount (₹)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {data.map((item, index) => (
                            <tr key={index}>
                                <td className="p-4 whitespace-nowrap">{formatDate(item.date)}</td>
                                <td className="p-4">{item.description}</td>
                                <td className="p-4 text-right font-mono">{formatCurrency(item.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="sticky bottom-0 bg-gov-surface/80 dark:bg-black/80 backdrop-blur-sm font-bold">
                        <tr>
                            <td colSpan={2} className="p-4 text-right">Total:</td>
                            <td className="p-4 text-right font-mono">{formatCurrency(total)}</td>
                        </tr>
                    </tfoot>
                </table>
                 {data.length === 0 && <div className="text-center p-8 text-gov-grey">No transactions in this category for the selected period.</div>}
            </div>
        </Modal>
    );
};