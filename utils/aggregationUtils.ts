/**
 * AGGREGATION UTILITIES FOR GENERAL (ALL) TAB
 * 
 * Functions to safely aggregate data from multiple businesses
 * Ensures no data duplication and maintains referential integrity
 * 
 * CRITICAL RULES:
 * - Vendors are GLOBAL (created once, used everywhere)
 * - All other data is aggregated from business tabs
 * - Each business record includes business_type field
 * - Calculations are done PER BUSINESS first, then merged
 * - Null safety checks on all arrays
 */

import { 
    AggregatedWorker, 
    AggregatedVehicle, 
    AggregatedExpense, 
    AggregatedEquipment,
    AggregatedDocument,
    AggregatedTransportLog,
    BusinessSummary,
    VendorPaymentSummary,
    BusinessType,
    GlobalVendor
} from '../types-general';

/**
 * RULE 7 — ERROR PREVENTION
 * Safety guard: Ensure data exists before aggregation
 */
export const ensureArray = <T,>(data: T[] | undefined | null): T[] => {
    if (!Array.isArray(data)) return [];
    return data;
};

/**
 * RULE 2 — GENERIC AGGREGATION ENGINE
 * Combines data from all businesses with business_type attribution
 */
export const aggregateByBusiness = <T extends { id: string }>(
    dataMap: Partial<Record<BusinessType, any[]>>
): Array<T & { business: BusinessType }> => {
    const result: Array<T & { business: BusinessType }> = [];
    
    const businessTypes: BusinessType[] = ['flyash', 'paver', 'contract'];
    
    businessTypes.forEach(business => {
        const items = ensureArray(dataMap[business]);
        items.forEach(item => {
            result.push({
                ...item,
                business
            });
        });
    });
    
    return result;
};

/**
 * RULE 2 — WORKERS AGGREGATION
 * Combines workers from all businesses with business badge
 */
export const aggregateWorkers = (
    flyashWorkers: any[] | undefined,
    paverWorkers: any[] | undefined,
    contractWorkers: any[] | undefined = []
): AggregatedWorker[] => {
    return aggregateByBusiness<any>({
        flyash: ensureArray(flyashWorkers),
        paver: ensureArray(paverWorkers),
        contract: ensureArray(contractWorkers)
    }).map(item => ({
        id: item.id,
        business: item.business,
        data: item
    }));
};

/**
 * RULE 2 — VEHICLES AGGREGATION
 * Combines vehicles from all businesses
 */
export const aggregateVehicles = (
    flyashVehicles: any[] | undefined,
    paverVehicles: any[] | undefined,
    contractVehicles: any[] | undefined = []
): AggregatedVehicle[] => {
    return aggregateByBusiness<any>({
        flyash: ensureArray(flyashVehicles),
        paver: ensureArray(paverVehicles),
        contract: ensureArray(contractVehicles)
    }).map(item => ({
        id: item.id,
        business: item.business,
        data: item
    }));
};

/**
 * RULE 2 — MATERIALS AGGREGATION
 * Aggregates unique materials across businesses
 */
export const aggregateMaterials = (
    flyashMaterials: any[] | undefined,
    paverMaterials: any[] | undefined
): Array<{ material: string; business: BusinessType[] }> => {
    const materialMap = new Map<string, BusinessType[]>();
    
    ensureArray(flyashMaterials).forEach(m => {
        const name = m.material || m.name || '';
        const existing = materialMap.get(name) || [];
        if (!existing.includes('flyash')) {
            materialMap.set(name, [...existing, 'flyash']);
        }
    });
    
    ensureArray(paverMaterials).forEach(m => {
        const name = m.material || m.name || '';
        const existing = materialMap.get(name) || [];
        if (!existing.includes('paver')) {
            materialMap.set(name, [...existing, 'paver']);
        }
    });
    
    return Array.from(materialMap.entries()).map(([material, business]) => ({
        material,
        business
    }));
};

/**
 * RULE 2 — EXPENSES AGGREGATION
 * Combines expenses from all businesses
 */
export const aggregateExpenses = (
    flyashExpenses: any[] | undefined,
    paverExpenses: any[] | undefined,
    contractExpenses: any[] | undefined = []
): AggregatedExpense[] => {
    return aggregateByBusiness<any>({
        flyash: ensureArray(flyashExpenses),
        paver: ensureArray(paverExpenses),
        contract: ensureArray(contractExpenses)
    }).map(item => ({
        id: item.id,
        business: item.business,
        category: item.category || 'Other',
        amount: item.amount || 0,
        date: item.date || new Date().toISOString(),
        title: item.title || item.description || 'Expense',
        data: item
    }));
};

/**
 * RULE 5 — CALCULATIONS (DO PER BUSINESS FIRST, THEN MERGE)
 * Total expenses calculated per business, then summed
 */
export const calculateTotalExpenses = (
    flyashExpenses: any[] | undefined,
    paverExpenses: any[] | undefined,
    contractExpenses: any[] | undefined = []
): number => {
    const flyashTotal = ensureArray(flyashExpenses).reduce((sum, e) => sum + (e.amount || 0), 0);
    const paverTotal = ensureArray(paverExpenses).reduce((sum, e) => sum + (e.amount || 0), 0);
    const contractTotal = ensureArray(contractExpenses).reduce((sum, e) => sum + (e.amount || 0), 0);
    
    return flyashTotal + paverTotal + contractTotal;
};

/**
 * RULE 6 — DOCUMENT LINKING
 * Structure for document aggregation
 */
export const aggregateDocuments = (
    flyashDocs: any[] | undefined,
    paverDocs: any[] | undefined,
    contractDocs: any[] | undefined = []
): Array<{
    id: string;
    file_url: string;
    business_type: BusinessType;
    module: string;
    reference_id: string;
}> => {
    return [
        ...ensureArray(flyashDocs).map(doc => ({
            id: doc.id,
            file_url: doc.file_url || doc.url,
            business_type: 'flyash' as BusinessType,
            module: doc.module || 'general',
            reference_id: doc.reference_id || ''
        })),
        ...ensureArray(paverDocs).map(doc => ({
            id: doc.id,
            file_url: doc.file_url || doc.url,
            business_type: 'paver' as BusinessType,
            module: doc.module || 'general',
            reference_id: doc.reference_id || ''
        })),
        ...ensureArray(contractDocs).map(doc => ({
            id: doc.id,
            file_url: doc.file_url || doc.url,
            business_type: 'contract' as BusinessType,
            module: doc.module || 'general',
            reference_id: doc.reference_id || ''
        }))
    ];
};

/**
 * RULE 1 — VENDOR PAYMENT SUMMARY
 * Combines vendor payments from all businesses
 * Vendors are global, payments are business-specific
 */
export const computeVendorPaymentSummary = (
    globalVendors: GlobalVendor[],
    flyashVendorPayments: any[] | undefined,
    paverVendorPayments: any[] | undefined,
    flyashPurchases: any[] | undefined,
    paverPurchases: any[] | undefined,
    contractVendorPayments: any[] | undefined = [],
    contractBills: any[] | undefined = []
): VendorPaymentSummary[] => {
    const summaries = new Map<string, VendorPaymentSummary>();
    
    // Initialize all vendors
    ensureArray(globalVendors).forEach(vendor => {
        if (!summaries.has(vendor.id)) {
            summaries.set(vendor.id, {
                vendorId: vendor.id,
                vendorName: vendor.name,
                totalPending: 0,
                totalPaid: 0,
                totalInvoiced: 0,
                businessSplitdown: [
                    { business: 'flyash', pending: 0, paid: 0 },
                    { business: 'paver', pending: 0, paid: 0 },
                    { business: 'contract', pending: 0, paid: 0 }
                ]
            });
        }
    });
    
    // Count FlyAsh payments
    ensureArray(flyashVendorPayments).forEach(payment => {
        if (summaries.has(payment.vendorId)) {
            const summary = summaries.get(payment.vendorId)!;
            summary.totalPaid += payment.amount || 0;
            const flyashIndex = summary.businessSplitdown.findIndex(b => b.business === 'flyash');
            if (flyashIndex >= 0) {
                summary.businessSplitdown[flyashIndex].paid += payment.amount || 0;
            }
        }
    });
    
    // Count FlyAsh purchases
    ensureArray(flyashPurchases).forEach(purchase => {
        if (purchase.vendorId && summaries.has(purchase.vendorId)) {
            const summary = summaries.get(purchase.vendorId)!;
            const purchaseAmount = purchase.amount || 0;
            const paidAmount = (purchase.payments || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
            const pending = purchaseAmount - paidAmount;
            summary.totalInvoiced += purchaseAmount;
            summary.totalPending += Math.max(0, pending);
            summary.totalPaid += paidAmount;
            
            const flyashIndex = summary.businessSplitdown.findIndex(b => b.business === 'flyash');
            if (flyashIndex >= 0) {
                summary.businessSplitdown[flyashIndex].pending += Math.max(0, pending);
                summary.businessSplitdown[flyashIndex].paid += paidAmount;
            }
        }
    });
    
    // Count Paver payments
    ensureArray(paverVendorPayments).forEach(payment => {
        if (summaries.has(payment.vendorId)) {
            const summary = summaries.get(payment.vendorId)!;
            summary.totalPaid += payment.amount || 0;
            const paverIndex = summary.businessSplitdown.findIndex(b => b.business === 'paver');
            if (paverIndex >= 0) {
                summary.businessSplitdown[paverIndex].paid += payment.amount || 0;
            }
        }
    });
    
    // Count Paver purchases
    ensureArray(paverPurchases).forEach(purchase => {
        if (purchase.vendorId && summaries.has(purchase.vendorId)) {
            const summary = summaries.get(purchase.vendorId)!;
            const purchaseAmount = purchase.amount || 0;
            const paidAmount = (purchase.payments || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
            const pending = purchaseAmount - paidAmount;
            summary.totalInvoiced += purchaseAmount;
            summary.totalPending += Math.max(0, pending);
            summary.totalPaid += paidAmount;
            
            const paverIndex = summary.businessSplitdown.findIndex(b => b.business === 'paver');
            if (paverIndex >= 0) {
                summary.businessSplitdown[paverIndex].pending += Math.max(0, pending);
                summary.businessSplitdown[paverIndex].paid += paidAmount;
            }
        }
    });
    
    return Array.from(summaries.values());
};

/**
 * RULE 3 — ENFORCE READ-ONLY FOR NON-VENDORS IN GENERAL TAB
 */
export const isGeneralTabReadOnly = (section: string): boolean => {
    const readOnlySections = ['workers', 'vehicles', 'materials', 'expenses', 'documents'];
    return readOnlySections.includes(section);
};

/**
 * RULE 10 — PERFORMANCE
 * Memoization dependencies for useCallback/useMemo
 */
export const getAggregationDependencies = (
    flyashWorkers: any,
    paverWorkers: any,
    contractWorkers: any,
    flyashExpenses: any,
    paverExpenses: any,
    contractExpenses: any,
    flyashVehicles: any,
    paverVehicles: any,
    contractVehicles: any
): string => {
    return [
        flyashWorkers, paverWorkers, contractWorkers,
        flyashExpenses, paverExpenses, contractExpenses,
        flyashVehicles, paverVehicles, contractVehicles
    ].map(d => JSON.stringify(d || [])).join('|');
};

/**
 * ===== FILTER & SORT UTILITIES =====
 */
export const filterByBusiness = <T extends { business: BusinessType }>(
    items: T[],
    business: BusinessType | 'all'
): T[] => {
    if (business === 'all') return items;
    return items.filter(item => item.business === business);
};

export const sortByDate = <T extends { date: string }>(
    items: T[],
    order: 'asc' | 'desc' = 'desc'
): T[] => {
    const sorted = [...items].sort((a, b) => {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
    return order === 'desc' ? sorted.reverse() : sorted;
};

export const sortByAmount = <T extends { amount: number }>(
    items: T[],
    order: 'asc' | 'desc' = 'desc'
): T[] => {
    const sorted = [...items].sort((a, b) => a.amount - b.amount);
    return order === 'desc' ? sorted.reverse() : sorted;
};

/**
 * EQUIPMENT / PLANT & MACHINERY AGGREGATION
 * Combines plant/equipment from Contract ERP
 * FlyAsh/Paver don't have plant tables per DDL
 */
export const aggregateEquipment = (
    contractPlant: any[] | undefined
): AggregatedEquipment[] => {
    return ensureArray(contractPlant).map(item => ({
        id: item.id,
        business: 'contract' as BusinessType,
        name: item.name || '',
        type: item.type || '',
        owner: item.owner || '',
        costPerHour: item.cost_per_hour || 0,
        data: item
    }));
};

/**
 * DOCUMENTS / ATTACHMENTS AGGREGATION
 * Combines attachments from Contract ERP
 */
export const aggregateAttachments = (
    contractAttachments: any[] | undefined
): AggregatedDocument[] => {
    return ensureArray(contractAttachments).map(item => ({
        id: item.id,
        business: 'contract' as BusinessType,
        documentName: item.document_name || item.documentName || 'Untitled',
        category: item.category || '',
        fileType: item.file_type || item.fileType || '',
        uploadedAt: item.uploaded_at || item.uploadedAt || '',
        notes: item.notes || '',
        data: item
    }));
};

/**
 * TRANSPORT / VEHICLE LOGS AGGREGATION
 * Combines vehicle logs from Contract ERP and vehicles from FlyAsh/Paver
 */
export const aggregateTransportLogs = (
    contractVehicleLogs: any[] | undefined
): AggregatedTransportLog[] => {
    return ensureArray(contractVehicleLogs).map(item => ({
        id: item.id,
        business: 'contract' as BusinessType,
        vehicleName: item.vehicle_name || item.vehicleName || '',
        date: item.date || '',
        totalHours: item.total_hours || item.totalHours || 0,
        totalCost: item.total_cost || item.totalCost || 0,
        notes: item.notes || '',
        data: item
    }));
};

/**
 * BUSINESS SUMMARY AGGREGATION
 * Calculates totals per business for the dashboard overview
 * Rule: Aggregate, not recalculate. Sum existing fields from each business.
 */
export const computeBusinessSummaries = (
    flyashState: any,
    paverState: any,
    contractState: any
): BusinessSummary[] => {
    const summaries: BusinessSummary[] = [];

    // FlyAsh summary
    if (flyashState) {
        const totalSales = ensureArray(flyashState.sales).reduce((s: number, sale: any) => s + (sale.amount || 0), 0);
        const totalExpenses = ensureArray(flyashState.expenses).reduce((s: number, e: any) => s + (e.amount || 0), 0);
        const totalPurchases = ensureArray(flyashState.purchases).reduce((s: number, p: any) => s + (p.amount || 0), 0);
        summaries.push({
            business: 'flyash',
            label: 'Fly Ash ERP',
            totalSales,
            totalExpenses: totalExpenses + totalPurchases,
            totalPurchases,
            netProfit: totalSales - totalExpenses - totalPurchases
        });
    }

    // Paver summary
    if (paverState) {
        const totalSales = ensureArray(paverState.sales).reduce((s: number, sale: any) => s + (sale.amount || 0), 0);
        const totalExpenses = ensureArray(paverState.expenses).reduce((s: number, e: any) => s + (e.amount || 0), 0);
        const totalPurchases = ensureArray(paverState.purchases).reduce((s: number, p: any) => s + (p.amount || 0), 0);
        summaries.push({
            business: 'paver',
            label: 'Paver ERP',
            totalSales,
            totalExpenses: totalExpenses + totalPurchases,
            totalPurchases,
            netProfit: totalSales - totalExpenses - totalPurchases
        });
    }

    // Contract summary
    if (contractState) {
        // Contract: bills = income, ledger expenses + other expenses + material purchases + plant + vehicle = expenses
        const totalBillIncome = ensureArray(contractState.bills).reduce((s: number, b: any) => s + (b.net_payable_amount || b.bill_amount || 0), 0);
        const ledgerExpenses = ensureArray(contractState.ledger_expenses).reduce((s: number, e: any) => s + (e.amount || 0), 0);
        const otherExpenses = ensureArray(contractState.other_expenses).reduce((s: number, e: any) => s + (e.amount || 0), 0);
        const materialPurchases = ensureArray(contractState.material_purchases).reduce((s: number, p: any) => {
            const total = (p.quantity || 0) * (p.price_per_unit || 0) + (p.vehicle_rent || 0) + (p.other_charges || 0);
            return s + total;
        }, 0);
        const plantLogCosts = ensureArray(contractState.plant_logs).reduce((s: number, l: any) => s + (l.total_cost || 0), 0);
        const plantExpenses = ensureArray(contractState.plant_expenses).reduce((s: number, e: any) => s + (e.amount || 0), 0);
        const vehicleLogCosts = ensureArray(contractState.vehicle_logs).reduce((s: number, l: any) => s + (l.total_cost || 0), 0);
        const commissions = ensureArray(contractState.commissions).reduce((s: number, c: any) => s + (c.amount || 0), 0);

        const totalExpenses = ledgerExpenses + otherExpenses + materialPurchases + plantLogCosts + plantExpenses + vehicleLogCosts + commissions;

        summaries.push({
            business: 'contract',
            label: 'Contract ERP',
            totalSales: totalBillIncome,
            totalExpenses,
            totalPurchases: materialPurchases,
            netProfit: totalBillIncome - totalExpenses
        });
    }

    return summaries;
};
