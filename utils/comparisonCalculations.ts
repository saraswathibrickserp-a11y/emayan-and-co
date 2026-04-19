
import { AppState, DateRange, Material, PnlSummary, ProductionRun, Sale, Expense } from '../types';

const isInRange = (date: string, range: DateRange): boolean => {
    if (!range.start || !range.end) return false;
    const d = new Date(date);
    const start = new Date(range.start);
    const end = new Date(range.end);
    // Normalize to avoid timezone issues
    d.setUTCHours(12,0,0,0);
    start.setUTCHours(0,0,0,0);
    end.setUTCHours(23,59,59,999);
    return d >= start && d <= end;
};

export interface ComparisonSummary {
    pnl: PnlSummary;
    production: {
        bricksProduced: number;
        avgMaterialCostPerBrick: number;
    };
    materialUsage: Record<Material, { quantityUsed: number; costOfUsage: number }>;
}

export const calculateComparisonSummary = (state: AppState, range: DateRange): ComparisonSummary => {
    const zeroedSummary: ComparisonSummary = {
        pnl: { totalRevenue: 0, totalMaterialCost: 0, totalExpenses: 0, netProfit: 0, bricksSold: 0 },
        production: { bricksProduced: 0, avgMaterialCostPerBrick: 0 },
        materialUsage: {} as Record<Material, { quantityUsed: number; costOfUsage: number }>,
    };
    state.materials.forEach(m => zeroedSummary.materialUsage[m] = { quantityUsed: 0, costOfUsage: 0 });

    if (!range.start || !range.end) {
        return zeroedSummary;
    }

    const salesInRange: Sale[] = state.sales.filter(s => isInRange(s.date, range));
    const productionRunsInRange: ProductionRun[] = state.productionRuns.filter(pr => isInRange(pr.date, range));
    const expensesInRange: Expense[] = state.expenses.filter(e => isInRange(e.date, range));

    // PNL Summary
    const totalRevenue = salesInRange.reduce((sum, s) => sum + s.amount, 0);
    const totalCOGS = salesInRange.reduce((sum, s) => sum + (s.cogs || 0), 0);
    const totalExpenses = expensesInRange.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = totalRevenue - totalCOGS - totalExpenses;
    const bricksSold = salesInRange.reduce((sum, s) => sum + (s.bricksSold || 0), 0);

    const pnl: PnlSummary = { 
        totalRevenue: totalRevenue, 
        totalMaterialCost: totalCOGS, 
        totalExpenses: totalExpenses, 
        netProfit: netProfit, 
        bricksSold: bricksSold 
    };

    // Production Summary
    const bricksProduced = productionRunsInRange.reduce((sum, pr) => sum + pr.bricksProduced, 0);
    const periodMaterialCost = productionRunsInRange.reduce((sum, pr) => sum + pr.totalMaterialCost, 0);
    const avgMaterialCostPerBrick = bricksProduced > 0 ? periodMaterialCost / bricksProduced : 0;

    const production = { bricksProduced: bricksProduced, avgMaterialCostPerBrick: avgMaterialCostPerBrick };

    // Material Usage Summary
    const materialUsage = {} as Record<Material, { quantityUsed: number; costOfUsage: number }>;
    for (const material of state.materials) {
        materialUsage[material] = { quantityUsed: 0, costOfUsage: 0 };
    }

    for (const run of productionRunsInRange) {
        for (const material of state.materials) {
            const consumption = run.materialConsumption[material];
            if (consumption) {
                materialUsage[material].quantityUsed += consumption.quantityUsed;
                materialUsage[material].costOfUsage += consumption.costOfUsage;
            }
        }
    }

    return { pnl: pnl, production: production, materialUsage: materialUsage };
};
