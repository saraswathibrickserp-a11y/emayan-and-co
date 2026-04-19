
import { AppState, SearchResultGroup, SearchableItem, Purchase, ProductionRun, Sale, Expense, Vendor, Worker } from '../types';
import { formatCurrency, formatNumber, formatDate } from './formatters';

const search = (query: string, text: string | undefined | null) => {
    if (!text) return false;
    return text.toLowerCase().includes(query.toLowerCase());
};

export const performSearch = (query: string, state: AppState): SearchResultGroup[] => {
    if (!query) return [];

    const vendorMap = new Map(state.vendors.map(v => [v.id, v.name]));
    const results: SearchableItem[] = [];

    // Search Purchases
    state.purchases.forEach((p: Purchase) => {
        const vendorName = p.vendorId ? vendorMap.get(p.vendorId) : '';
        if (search(query, p.material) || search(query, vendorName)) {
            results.push({
                id: p.id,
                type: 'Purchase',
                title: `${p.material} (${formatNumber(p.quantity, 0)} KG)`,
                description: `From ${vendorName || 'N/A'} for ${formatCurrency(p.amount)}`,
                date: p.date,
                navigateTo: 'Inventory (Purchases)',
                original: p
            });
        }
    });

    // Search Production Runs
    state.productionRuns.forEach((pr: ProductionRun) => {
        if (search(query, String(pr.bricksProduced)) || search(query, formatDate(pr.date))) {
            results.push({
                id: pr.id,
                type: 'Production',
                title: `Produced ${formatNumber(pr.bricksProduced, 0)} Bricks`,
                description: `Material Cost: ${formatCurrency(pr.totalMaterialCost)}`,
                date: pr.date,
                navigateTo: 'Production',
                original: pr
            });
        }
    });

    // Search Sales
    state.sales.forEach((s: Sale) => {
        if (search(query, s.particulars)) {
            results.push({
                id: s.id,
                type: 'Sale',
                title: s.particulars,
                description: `Sold ${s.bricksSold ? formatNumber(s.bricksSold, 0) + ' bricks for' : ''} ${formatCurrency(s.amount)}`,
                date: s.date,
                navigateTo: 'Sales',
                original: s
            });
        }
    });
    
    // Search Expenses
    state.expenses.forEach((e: Expense) => {
        if (search(query, e.title) || search(query, e.category) || search(query, e.notes)) {
            results.push({
                id: e.id,
                type: 'Expense',
                title: e.title,
                description: `${e.category} - ${formatCurrency(e.amount)}`,
                date: e.date,
                navigateTo: 'Expenses',
                original: e
            });
        }
    });

    // Search Vendors
    state.vendors.forEach((v: Vendor) => {
        if (search(query, v.name) || search(query, v.contactPerson) || search(query, v.phone) || search(query, v.email)) {
            results.push({
                id: v.id,
                type: 'Vendor',
                title: v.name,
                description: v.contactPerson || v.phone || v.email || 'No contact info',
                navigateTo: 'Vendors',
                original: v
            });
        }
    });

    // Search Workers
    state.workers.forEach((w: Worker) => {
        if (search(query, w.name) || search(query, w.workerId) || search(query, w.designation)) {
            results.push({
                id: w.id,
                type: 'Worker',
                title: `${w.name} (${w.workerId})`,
                description: w.designation || 'No designation',
                navigateTo: 'Attendance',
                original: w
            });
        }
    });

    // Group results
    const grouped = results.reduce((acc, item) => {
        let category = `${item.type}s`;
        if(item.type === 'Worker') category = 'Workers';
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(item);
        return acc;
    }, {} as Record<string, SearchableItem[]>);
    
    return Object.entries(grouped).map(([category, items]) => ({
        category: category.replace('Purchases', 'Inventory (Purchases)'),
        items: items,
    }));
};
