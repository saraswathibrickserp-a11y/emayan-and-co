import {
  AppState,
  OpeningStock,
  Purchase,
  ProductionRun,
  Material,
  MaterialLedgers,
  FinishedGoods,
  DateRange,
  PnlSummary,
  Sale,
  Expense,
  SalaryRecord,
  ProductionMaterialConsumption
} from '../types';

/* ---------------- Utilities ---------------- */

const compareDates = (a: string, b: string) =>
  new Date(a).getTime() - new Date(b).getTime();

/* ---------------- Core Processor ---------------- */

/**
 * Processes the entire timeline of transactions to compute weighted average costs (WAC),
 * COGS, and current stock levels for materials and finished goods.
 */
export const processTransactions = (
  state: AppState
): {
  salesWithCogs: Sale[];
  productionRunsWithCost: ProductionRun[];
  finalMaterialLedgers: MaterialLedgers;
  finalFinishedGoods: FinishedGoods;
} => {
  const {
    materials,
    openingStock,
    purchases,
    productionRuns,
    sales,
    expenses,
    salaryRecords = [],
    settings,
    recipe
  } = state;

  // --- Robust Material Ledgers Initialization ---
  const matLedgers: MaterialLedgers = {} as MaterialLedgers;
  materials.forEach(mat => {
    const os = openingStock[mat] || { quantity: 0, price: 0 };
    matLedgers[mat] = {
      totalQuantity: os.quantity,
      totalValue: os.quantity * os.price,
      avgCost: os.quantity > 0 ? os.price : 0
    };
  });

  // --- Finished Goods Ledger Initialization ---
  const openingFgStock = settings.openingBrickStock || 0;
  const openingFgValue = openingFgStock * (settings.openingBrickValue || 0);
  let lastValidFgAvgCost = openingFgStock > 0 ? settings.openingBrickValue : 0;
  const fgLedger = {
    quantity: openingFgStock,
    value: openingFgValue,
    avgCost: lastValidFgAvgCost
  };

  // --- Timeline: All events in strict date order ---
  type EventType = 'PURCHASE' | 'PRODUCTION' | 'SALE' | 'DAMAGE';
  type TimelineEvent = {
    type: EventType;
    date: string;
    data: Purchase | ProductionRun | Sale | Expense;
  };
  const timeline: TimelineEvent[] = [
    ...purchases.map(p => ({ type: 'PURCHASE' as const, date: p.date, data: p })),
    ...productionRuns.map(p => ({ type: 'PRODUCTION' as const, date: p.date, data: p })),
    ...sales.map(s => ({ type: 'SALE' as const, date: s.date, data: s })),
    ...expenses.filter(e => e.category === 'Brick Damage' && e.damagedBricks && e.damagedBricks > 0).map(e => ({ type: 'DAMAGE' as const, date: e.date, data: e }))
  ].sort((a, b) => {
    const d = compareDates(a.date, b.date);
    if (d !== 0) return d;
    const order: Record<EventType, number> = { PURCHASE: 0, PRODUCTION: 1, SALE: 2, DAMAGE: 3 };
    return order[a.type] - order[b.type];
  });

  const processedSales: Sale[] = [];
  const processedRuns: ProductionRun[] = [];

  // --- Overhead: Indirect expenses + Disbursement Salary ---
  const indirectExpenses = expenses.filter(e => e.category !== 'Brick Damage');
  const totalProductionCount = productionRuns.reduce((sum, r) => sum + r.bricksProduced, 0);
  const totalIndirectExpense = indirectExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSalaryExpense = salaryRecords.reduce((sum, r) => sum + (r.salary || 0), 0);
  const totalOverhead = totalIndirectExpense + totalSalaryExpense;
  
  const overheadPerBrick = totalProductionCount > 0 ? totalOverhead / totalProductionCount : 0;

  // --- Event Processing ---
  for (const event of timeline) {
    if (event.type === 'PURCHASE') {
      const p = event.data as Purchase;
      const ledger = matLedgers[p.material];
      if (ledger) {
        const newQty = ledger.totalQuantity + p.quantity;
        const newValue = ledger.totalValue + p.amount;
        ledger.totalQuantity = newQty;
        ledger.totalValue = newValue;
        ledger.avgCost = newQty > 0 ? newValue / newQty : ledger.avgCost;
      }
    } else if (event.type === 'PRODUCTION') {
      const run = event.data as ProductionRun;
      let runMaterialCost = 0;
      const consumption: Record<Material, ProductionMaterialConsumption> = {} as any;
      const recipeUsed = run.recipeUsed || recipe;
      
      materials.forEach(mat => {
        const qtyPerBrick = recipeUsed[mat] || 0;
        const qtyUsed = qtyPerBrick * run.bricksProduced;
        if (qtyUsed > 0) {
          const ledger = matLedgers[mat];
          const cost = qtyUsed * ledger.avgCost;
          ledger.totalQuantity -= qtyUsed;
          ledger.totalValue -= cost;
          runMaterialCost += cost;
          consumption[mat] = { quantityUsed: qtyUsed, costOfUsage: cost, avgCostAtTime: ledger.avgCost };
        }
      });

      // Fallback to database-stored cost if local WAC calculation results in 0 
      // (This happens if no purchases were added before production runs)
      const finalRunCost = runMaterialCost || run.totalMaterialCost || 0;

      const newFgQty = fgLedger.quantity + run.bricksProduced;
      const newFgValue = fgLedger.value + finalRunCost;
      fgLedger.quantity = newFgQty;
      fgLedger.value = newFgValue;
      if (newFgQty > 0) {
        fgLedger.avgCost = newFgValue / newFgQty;
        lastValidFgAvgCost = fgLedger.avgCost;
      }
      processedRuns.push({ 
          ...run, 
          totalMaterialCost: finalRunCost, 
          materialConsumption: consumption 
      });
    } else if (event.type === 'SALE') {
        const s = event.data as Sale;
        const sold = s.bricksSold || 0;
        const materialCogs = sold * lastValidFgAvgCost;
        const totalCogs = materialCogs + (sold * overheadPerBrick);

        fgLedger.quantity -= sold;
        fgLedger.value -= materialCogs;

        processedSales.push({
          ...s,
          cogs: totalCogs,
          materialCogs: materialCogs, 
          overheadCogs: sold * overheadPerBrick 
        });
      } else if (event.type === 'DAMAGE') {
        const e = event.data as Expense;
        const damaged = e.damagedBricks || 0;
        const lossValue = damaged * fgLedger.avgCost;
        fgLedger.quantity -= damaged;
        fgLedger.value -= lossValue;
      }
  }

  const finalFinishedGoods: FinishedGoods = {
    produced: totalProductionCount,
    sold: sales.reduce((s, r) => s + (r.bricksSold || 0), 0),
    damaged: expenses.reduce((s, e) => s + (e.damagedBricks || 0), 0),
    balance: fgLedger.quantity,
    stockValue: fgLedger.value,
    avgCostPerBrick: fgLedger.avgCost // Uses the WAC of the stock
  };

  return { 
    salesWithCogs: processedSales, 
    productionRunsWithCost: processedRuns, 
    finalMaterialLedgers: matLedgers, 
    finalFinishedGoods: finalFinishedGoods 
  };
};

export const calculateMaterialLedgers = (
  openingStock: OpeningStock, 
  purchases: Purchase[], 
  productionRuns: ProductionRun[], 
  materials: Material[]
): MaterialLedgers => {
    return processTransactions({
        materials: materials, 
        openingStock: openingStock, 
        purchases: purchases, 
        productionRuns: productionRuns, 
        sales: [], 
        expenses: [],
        settings: { companyProfile: {} as any, openingBrickStock: 0, openingBrickValue: 0 },
        recipe: {} as any, 
        vendors: [], 
        vendorPayments: [], 
        workers: [], 
        attendanceRecords: [], 
        salaryRecords: [], 
        activityLog: [], 
        customExpenseCategories: [], 
        deletedDefaultCategories: [],
        workerAdvances: [],
        vehicles: []
    } as AppState).finalMaterialLedgers;
};

export const calculateMaterialLedgersAtDate = (
  openingStock: OpeningStock, 
  purchases: Purchase[], 
  productionRuns: ProductionRun[], 
  materials: Material[], 
  date: string
): MaterialLedgers => {
    return calculateMaterialLedgers(
        openingStock, 
        purchases.filter(p => p.date <= date), 
        productionRuns.filter(p => p.date <= date), 
        materials
    );
};

export const calculatePnlSummary = (sales: Sale[], expenses: Expense[], salaryRecords: SalaryRecord[], range: DateRange): PnlSummary => {
    const filteredSales = sales.filter(s => s.date >= range.start && s.date <= range.end);
    const filteredExpenses = expenses.filter(e => e.date >= range.start && e.date <= range.end);
    const filteredSalaries = salaryRecords.filter(r => r.date >= range.start && r.date <= range.end);
    
    const totalRevenue = filteredSales.reduce((sum, s) => sum + (s.amount || 0), 0);
    const totalCOGS = filteredSales.reduce((sum, s) => sum + (s.cogs || 0), 0);
    const totalIndirectExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalSalaries = filteredSalaries.reduce((sum, r) => sum + (r.salary || 0), 0);
    
    const totalExpenses = totalIndirectExpenses + totalSalaries;

    return {
      totalRevenue: totalRevenue,
      totalMaterialCost: totalCOGS,
      totalExpenses: totalExpenses,
      netProfit: totalRevenue - totalCOGS - totalExpenses,
      bricksSold: filteredSales.reduce((sum, s) => sum + (s.bricksSold || 0), 0)
    };
};

export const calculateFullCostMetrics = (state: AppState) => {
    const { finalFinishedGoods } = processTransactions(state);
    return { avgFullCostPerBrick: finalFinishedGoods.avgCostPerBrick };
};
