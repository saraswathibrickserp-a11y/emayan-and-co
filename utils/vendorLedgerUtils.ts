/**
 * VENDOR LEDGER UTILITIES
 * Comprehensive vendor financial tracking across all businesses
 */

import { GlobalVendor } from '../types-general';

export interface VendorTransaction {
    id: string;
    date: string;
    type: 'purchase' | 'payment';
    business: 'flyash' | 'paver' | 'contract';
    reference: string;
    debit: number;
    credit: number;
    balance: number;
}

export interface VendorLedgerSummary {
    vendorId: string;
    vendorName: string;
    vendorPhone?: string;
    totalPurchase: number;
    totalPaid: number;
    pending: number;
    lastTransactionDate?: string;
    businessBreakdown: {
        flyash: { purchases: number; payments: number; pending: number };
        paver: { purchases: number; payments: number; pending: number };
        contract: { purchases: number; payments: number; pending: number };
    };
}

/**
 * Calculate vendor ledger from all business states
 */
export const calculateVendorLedger = (
    vendorId: string,
    flyashPurchases: any[] | undefined,
    flyashPayments: any[] | undefined,
    paverPurchases: any[] | undefined,
    paverPayments: any[] | undefined,
    contractPurchases: any[] | undefined,
    contractPayments: any[] | undefined
): VendorLedgerSummary => {
    const ensureArray = <T,>(arr: T[] | undefined): T[] => Array.isArray(arr) ? arr : [];

    // Calculate per business
    const flyashData = {
        purchases: ensureArray(flyashPurchases)
            .filter(p => p.vendorId === vendorId)
            .reduce((sum, p) => sum + (p.amount || 0), 0),
        payments: ensureArray(flyashPayments)
            .filter(p => p.vendorId === vendorId)
            .reduce((sum, p) => sum + (p.amount || 0), 0),
    };

    const paverData = {
        purchases: ensureArray(paverPurchases)
            .filter(p => p.vendorId === vendorId)
            .reduce((sum, p) => sum + (p.amount || 0), 0),
        payments: ensureArray(paverPayments)
            .filter(p => p.vendorId === vendorId)
            .reduce((sum, p) => sum + (p.amount || 0), 0),
    };

    const contractData = {
        purchases: ensureArray(contractPurchases)
            .filter(p => p.vendorId === vendorId)
            .reduce((sum, p) => sum + (p.amount || 0), 0),
        payments: ensureArray(contractPayments)
            .filter(p => p.vendorId === vendorId)
            .reduce((sum, p) => sum + (p.amount || 0), 0),
    };

    const totalPurchase = flyashData.purchases + paverData.purchases + contractData.purchases;
    const totalPaid = flyashData.payments + paverData.payments + contractData.payments;
    const pending = totalPurchase - totalPaid;

    return {
        vendorId,
        vendorName: '',
        totalPurchase,
        totalPaid,
        pending,
        businessBreakdown: {
            flyash: { purchases: flyashData.purchases, payments: flyashData.payments, pending: flyashData.purchases - flyashData.payments },
            paver: { purchases: paverData.purchases, payments: paverData.payments, pending: paverData.purchases - paverData.payments },
            contract: { purchases: contractData.purchases, payments: contractData.payments, pending: contractData.purchases - contractData.payments },
        },
    };
};

/**
 * Get all transactions for a vendor with running balance
 */
export const getVendorTransactions = (
    vendorId: string,
    flyashPurchases: any[] | undefined,
    flyashPayments: any[] | undefined,
    paverPurchases: any[] | undefined,
    paverPayments: any[] | undefined,
    contractPurchases: any[] | undefined,
    contractPayments: any[] | undefined
): VendorTransaction[] => {
    const ensureArray = <T,>(arr: T[] | undefined): T[] => Array.isArray(arr) ? arr : [];

    const transactions: Array<VendorTransaction & { sortDate: number }> = [];

    // FlyAsh purchases
    ensureArray(flyashPurchases)
        .filter(p => p.vendorId === vendorId)
        .forEach(p => {
            transactions.push({
                id: `fp-${p.id}`,
                date: p.date || new Date().toISOString(),
                type: 'purchase',
                business: 'flyash',
                reference: p.invoiceNumber || `Purchase #${p.id.slice(0, 8)}`,
                debit: p.amount || 0,
                credit: 0,
                balance: 0,
                sortDate: new Date(p.date || 0).getTime(),
            });
        });

    // FlyAsh payments
    ensureArray(flyashPayments)
        .filter(p => p.vendorId === vendorId)
        .forEach(p => {
            transactions.push({
                id: `fpa-${p.id}`,
                date: p.date || new Date().toISOString(),
                type: 'payment',
                business: 'flyash',
                reference: p.paymentMode ? `Payment (${p.paymentMode})` : `Payment #${p.id.slice(0, 8)}`,
                debit: 0,
                credit: p.amount || 0,
                balance: 0,
                sortDate: new Date(p.date || 0).getTime(),
            });
        });

    // Paver purchases
    ensureArray(paverPurchases)
        .filter(p => p.vendorId === vendorId)
        .forEach(p => {
            transactions.push({
                id: `pp-${p.id}`,
                date: p.date || new Date().toISOString(),
                type: 'purchase',
                business: 'paver',
                reference: p.invoiceNumber || `Purchase #${p.id.slice(0, 8)}`,
                debit: p.amount || 0,
                credit: 0,
                balance: 0,
                sortDate: new Date(p.date || 0).getTime(),
            });
        });

    // Paver payments
    ensureArray(paverPayments)
        .filter(p => p.vendorId === vendorId)
        .forEach(p => {
            transactions.push({
                id: `ppa-${p.id}`,
                date: p.date || new Date().toISOString(),
                type: 'payment',
                business: 'paver',
                reference: p.paymentMode ? `Payment (${p.paymentMode})` : `Payment #${p.id.slice(0, 8)}`,
                debit: 0,
                credit: p.amount || 0,
                balance: 0,
                sortDate: new Date(p.date || 0).getTime(),
            });
        });

    // Contract purchases
    ensureArray(contractPurchases)
        .filter(p => p.vendorId === vendorId)
        .forEach(p => {
            transactions.push({
                id: `cp-${p.id}`,
                date: p.date || new Date().toISOString(),
                type: 'purchase',
                business: 'contract',
                reference: p.invoiceNumber || `Purchase #${p.id.slice(0, 8)}`,
                debit: (p.amount || 0),
                credit: 0,
                balance: 0,
                sortDate: new Date(p.date || 0).getTime(),
            });
        });

    // Contract payments
    ensureArray(contractPayments)
        .filter(p => p.vendorId === vendorId)
        .forEach(p => {
            transactions.push({
                id: `cpa-${p.id}`,
                date: p.date || new Date().toISOString(),
                type: 'payment',
                business: 'contract',
                reference: p.paymentMode ? `Payment (${p.paymentMode})` : `Payment #${p.id.slice(0, 8)}`,
                debit: 0,
                credit: p.amount || 0,
                balance: 0,
                sortDate: new Date(p.date || 0).getTime(),
            });
        });

    // Sort by date (latest first)
    transactions.sort((a, b) => b.sortDate - a.sortDate);

    // Calculate running balance (from oldest to newest for balance calc)
    const sortedForBalance = [...transactions].sort((a, b) => a.sortDate - b.sortDate);
    let runningBalance = 0;
    const balanceMap = new Map<string, number>();

    sortedForBalance.forEach(t => {
        runningBalance += t.debit - t.credit;
        balanceMap.set(t.id, runningBalance);
    });

    // Apply running balances
    return transactions.map(t => ({
        ...t,
        balance: balanceMap.get(t.id) || 0,
        sortDate: undefined,
    })) as VendorTransaction[];
};

/**
 * Filter transactions by criteria
 */
export const filterTransactions = (
    transactions: VendorTransaction[],
    filters: {
        business?: 'all' | 'flyash' | 'paver' | 'contract';
        transactionType?: 'all' | 'purchase' | 'payment';
        dateFrom?: string;
        dateTo?: string;
    }
): VendorTransaction[] => {
    return transactions.filter(t => {
        if (filters.business && filters.business !== 'all' && t.business !== filters.business) {
            return false;
        }
        if (filters.transactionType && filters.transactionType !== 'all' && t.type !== filters.transactionType) {
            return false;
        }
        if (filters.dateFrom && new Date(t.date) < new Date(filters.dateFrom)) {
            return false;
        }
        if (filters.dateTo && new Date(t.date) > new Date(filters.dateTo)) {
            return false;
        }
        return true;
    });
};
