import type React from 'react';

// PAVER ERP TYPES - Complete mirror of types.ts for full isolation

export type PaverMaterial = string;

export type PaverRecipe = Record<PaverMaterial, number>;

export interface PaverOpeningStockItem {
    quantity: number;
    price: number;
}

export type PaverOpeningStock = Record<PaverMaterial, PaverOpeningStockItem>;

export interface PaverVendor {
    id: string;
    name: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
    paymentTerms?: string;
    openingBalance?: number; 
}

export interface PaverPurchasePayment {
    id: string;
    purchaseId: string;
    date: string;
    amount: number;
    mode: PaymentMode;
    notes?: string;
}

export interface PaverVendorPayment {
    id: string;
    vendorId: string;
    date: string;
    amount: number;
    mode: PaymentMode;
    notes?: string;
}

export interface PaverPurchase {
    id: string;
    date: string;
    material: PaverMaterial;
    quantity: number;
    unit?: string;
    amount: number;
    vendorId?: string;
    paymentStatus: PaymentStatus;
    payments: PaverPurchasePayment[];
}

export interface PaverProductionMaterialConsumption {
    quantityUsed: number;
    costOfUsage: number;
    avgCostAtTime: number;
}

export interface PaverAssignedWorker { 
    worker_id: string;
    worker_name: string;
    group_id: string;
    group_name: string;
}

export interface PaverProductionRun {
    id: string;
    date: string;
    unitsProduced: number;  // Changed from bricksProduced to unitsProduced (more generic)
    bricksProduced?: number;  // Alias for compatibility with shared components (mirrors unitsProduced)
    recipeUsed: PaverRecipe;
    materialConsumption: Record<PaverMaterial, PaverProductionMaterialConsumption>;
    totalMaterialCost: number;
    assignedWorkers?: PaverAssignedWorker[]; 
}

export type PaymentMode = 'Cash' | 'Bank Transfer' | 'UPI' | 'Cheque' | 'Other';
export const PAYMENT_MODES: PaymentMode[] = ['Cash', 'Bank Transfer', 'UPI', 'Cheque', 'Other'];

export interface PaverPayment {
    id: string;
    date: string;
    amount: number;
    mode: PaymentMode;
    notes?: string;
}

export type PaymentStatus = 'Paid' | 'Unpaid' | 'Partially Paid';

export interface PaverInvoiceLineItem {
    description: string;
    hsnCode: string;
    quantity: number;
    rate: number;
    amount: number;
}

export interface PaverInvoiceSettings {
    accentColor: string; 
    fontFamily: string;
    notes?: string;
    terms?: string;
    logo?: string; 
    headerTitle?: string;
}

export interface PaverInvoiceDetails {
    billNo: string;
    invoiceDate: string;
    gstType: 'Intra-state' | 'Inter-state';
    gstRate: number; 
    taxableValue: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    totalTax: number;
    invoiceTotal: number;
    totalPaid?: number; 
    balanceDue?: number; 
    amountInWords: string;
    customerDetails: {
        name: string;
        phone: string;
        address: string;
        gstin?: string;
    };
    companyDetails: PaverCompanyProfile;
    lineItems: PaverInvoiceLineItem[];
    settings?: PaverInvoiceSettings; 
    watermark?: string; 
    payments?: PaverPayment[];
}

export interface PaverInvoice {
    id: string;
    saleId: string;
    billNo: string;
    invoiceDate: string;
    invoiceData: PaverInvoiceDetails;
    gstData: { type: string; rate: number };
    totals: { taxable: number; tax: number; grandTotal: number };
    createdAt: string;
}

export interface PaverInvoiceAuditLog {
    id: string;
    invoiceId: string;
    action: 'generated' | 'edited' | 'exported';
    oldValue?: any;
    newValue?: any;
    timestamp: string;
    userId: string;
}

export type PaverLabourType = 'Loading & Unloading' | 'Loading' | 'Unloading' | 'Crane' | 'Nil';

export interface PaverVehicle {
    id: string;
    vehicleNumber: string;
    vehicleType?: string;
    ownerName?: string;
}

export interface PaverSale {
    id: string;
    date: string;
    particulars: string;
    billNo: string;
    unitsSold?: number;  // Changed from bricksSold
    pricePerUnit?: number;  // Changed from pricePerBrick
    amount: number;
    previousBalance?: number; 
    paymentStatus: PaymentStatus;
    payments: PaverPayment[];
    cogs?: number;
    materialCogs?: number;
    overheadCogs?: number;
    invoice?: PaverInvoiceDetails; 
    labourType?: PaverLabourType; 
    pieceRate?: number; 
    assignedWorkers?: PaverAssignedWorker[]; 
    vehicleId?: string;
    driverId?: string;
}

export type PaverExpenseCategory = 'Snacks' | 'Current Bill' | 'Workers Salary' | 'Lorry Drivers Salary' | 'Lorry Rent' | 'Worker\'s Transport Fare' | 'Block Damage' | 'Others';

export interface PaverExpense {
    id: string;
    date: string;
    title: string;
    category: string;
    amount: number;
    notes?: string;
    damagedUnits?: number;  // Changed from damagedBricks
}

export interface PaverActivityLogEntry {
    id: string;
    timestamp: string;
    type: 'Purchase' | 'Production' | 'Sale' | 'Expense' | 'Settings' | 'Opening Stock' | 'System' | 'Payment' | 'Worker' | 'Attendance' | 'Salary Payout';
    description: string;
    details: object;
}

export type PaverAttendanceStatus = 'Present' | 'Absent' | 'Half Day' | 'Load' | 'Production' | 'Loading' | 'Unloading' | 'Loading & Unloading' | 'Crane';
export const PAVER_ATTENDANCE_STATUSES: PaverAttendanceStatus[] = ['Present', 'Absent', 'Half Day', 'Load', 'Production', 'Loading', 'Unloading', 'Loading & Unloading', 'Crane'];

export type PaverAttendanceSource = 'Production' | 'Sales' | 'Manual' | 'System';

export interface PaverAttendanceRecord {
    id: string;
    date: string; 
    workerId: string;
    status: PaverAttendanceStatus;
    otHours?: number;
    notes?: string;
    source: PaverAttendanceSource; 
    sourceRefId?: string | null; 
}

export type PaverWorkerStatus = 'ACTIVE' | 'INACTIVE';
export type PaverSalaryMode = 'REGULAR' | 'PIECE_RATE';

export interface PaverWorkerGroup {
    id: string;
    groupName: string;
    salaryMode: PaverSalaryMode;
    dailyWage?: number; 
    pieceRate?: number; 
    pieceUnit?: string; 
    createdAt: string;
}

export interface PaverWorker {
    id: string;
    workerId: string; 
    name: string;
    mobile?: string;
    address?: string;
    groupId?: string; 
    joiningDate: string;
    status: PaverWorkerStatus;
    openingAdvance: number;
    salaryMode: PaverSalaryMode; 
    dailyWage: number; 
    pieceRate: number; 
    createdAt: string;
    designation?: string; 
}

export interface PaverWorkerAdvance {
    id: string;
    workerId: string;
    date: string;
    amount: number;
    notes?: string;
}

export interface PaverSalaryRecord {
    id: string;
    worker_id: string;
    date: string; 
    gross_salary: number; 
    salary: number; 
    advance_deducted: number;
    workers?: {
        name: string;
        designation: string;
    };
}

export interface PaverCompanyProfile {
    name: string;
    ownerName: string;
    mobile: string;
    whatsapp: string;
    address: string;
    gst: string;
    logo: string; 
    email?: string;
    hsn?: string;
    state?: string;
    declaration?: string;
}

export interface PaverAppState {
    materials: string[];
    recipe: PaverRecipe;
    openingStock: PaverOpeningStock;
    purchases: PaverPurchase[];
    productionRuns: PaverProductionRun[];
    sales: PaverSale[];
    expenses: PaverExpense[];
    vendors: PaverVendor[];
    vendorPayments: PaverVendorPayment[];
    workers: PaverWorker[];
    workerGroups: PaverWorkerGroup[];
    workerAdvances: PaverWorkerAdvance[]; 
    attendanceRecords: PaverAttendanceRecord[];
    salaryRecords: PaverSalaryRecord[];
    activityLog: PaverActivityLogEntry[];
    customExpenseCategories: string[];
    deletedDefaultCategories: string[];
    vehicles: PaverVehicle[];
    settings: {
        companyProfile: PaverCompanyProfile;
        openingUnitStock: number;  // Changed from openingBrickStock
        openingUnitValue: number;  // Changed from openingBrickValue
        openingUnitStockLastUpdated?: string;  // Changed from openingBrickStockLastUpdated
    };
}

export interface PaverMaterialLedger {
    totalQuantity: number;
    totalValue: number;
    avgCost: number;
}

export type PaverMaterialLedgers = Record<PaverMaterial, PaverMaterialLedger>;

export interface PaverFinishedGoods {
    produced: number;
    sold: number;
    damaged: number;
    balance: number;
    avgCostPerUnit: number;  // Changed from avgCostPerBrick
    stockValue: number;
}

export type PaverPage = 'General (All)' | 'Dashboard' | 'Inventory (Purchases)' | 'Production' | 'Sales' | 'Expenses' | 'Vendors' | 'Workers' | 'Attendance' | 'Settings';

export interface PaverDateRange {
    start: string;
    end: string;
}

export interface PaverPnlSummary {
    totalRevenue: number;
    totalMaterialCost: number;
    totalExpenses: number;
    netProfit: number;
    unitsSold: number;  // Changed from bricksSold
}

export type PaverUndoableActionType = 
    | 'ADD_PURCHASE' | 'UPDATE_PURCHASE' | 'DELETE_PURCHASES' | 'BULK_ADD_PURCHASES'
    | 'ADD_PRODUCTION' | 'UPDATE_PRODUCTION' | 'DELETE_PRODUCTION' | 'BULK_ADD_PRODUCTION'
    | 'ADD_SALE' | 'UPDATE_SALE' | 'DELETE_SALES' | 'BULK_ADD_SALES'
    | 'ADD_EXPENSE' | 'UPDATE_EXPENSE' | 'DELETE_EXPENSES' | 'BULK_ADD_EXPENSES'
    | 'ADD_VENDOR' | 'UPDATE_VENDOR' | 'DELETE_VENDORS' | 'BULK_ADD_VENDORS'
    | 'ADD_WORKER' | 'UPDATE_WORKER' | 'DELETE_WORKERS' | 'ADD_WORKER_GROUP' | 'UPDATE_WORKER_GROUP' | 'DELETE_WORKER_GROUPS'
    | 'UPSERT_ATTENDANCE' | 'DELETE_ATTENDANCE'
    | 'ADD_VENDOR_PAYMENT' | 'DELETE_VENDOR_PAYMENTS'
    | 'UPDATE_RECIPE'
    | 'UPDATE_OPENING_STOCK'
    | 'UPDATE_OPENING_UNIT_STOCK'
    | 'UPDATE_COMPANY_PROFILE'
    | 'ADD_PAYMENT_TO_SALE'
    | 'MARK_SALE_AS_PAID' | 'MARK_SALE_AS_UNPAID'
    | 'ADD_PAYMENT_TO_PURCHASE' | 'DELETE_PAYMENT_FROM_PURCHASE'
    | 'CLEAR_DATA'
    | 'ADD_CUSTOM_EXPENSE_CATEGORY' | 'UPDATE_CUSTOM_EXPENSE_CATEGORY' | 'DELETE_EXPENSE_CATEGORY'
    | 'ADD_MATERIAL' | 'UPDATE_MATERIAL' | 'DELETE_MATERIAL'
    | 'DELETE_SALARY_RECORD'
    | 'ADD_WORKER_ADVANCE' | 'ADD_WORKER_SALARY_PAYMENT'; 

export interface PaverUndoableAction {
    id: string;
    timestamp: string;
    type: PaverUndoableActionType;
    payload: {
        previousState: Partial<PaverAppState>; 
        newState: Partial<PaverAppState>;
    };
    description: string;
}

export interface PaverAttendanceContribution { 
    date: string;
    status: PaverAttendanceStatus;
    daysCounted: number;
    dailyWage: number;
    amount: number;
    notes?: string;
}

export interface PaverProductionContribution {
    date: string;
    batchId: string;
    unitsProduced: number;  // Changed from bricksProduced
    ratePerUnit: number;  // Changed from ratePerUnit (same name but different context)
    unitType: string; 
    amount: number;
}

export interface PaverSalesContribution {
    date: string;
    saleRef: string; 
    workType: PaverLabourType;
    unitsInSale: number;  // Changed from bricksInSale
    ratePerUnit: number;  // Changed from ratePerBrick
    amount: number;
}

export interface PaverWorkerSalaryBreakdown {
    worker: PaverWorker;
    group: PaverWorkerGroup | null;
    totalAttendanceEarnings: number;
    attendanceContributions: PaverAttendanceContribution[];
    totalProductionSalary: number;
    productionContributions: PaverProductionContribution[];
    totalSalesSalary: number;
    salesContributions: PaverSalesContribution[];
    totalPotentialGrossEarnings: number; 
    currentUnpaidGrossEarnings: number; 
    advanceBalance: number;
    netPayable: number;
    lastPaymentDate: string | null;
    salaryPaymentHistory: PaverSalaryRecord[];
}

export interface PaverAppStateHook {
    state: PaverAppState;
    setState: React.Dispatch<React.SetStateAction<PaverAppState>>;
    updateRecipe: (material: PaverMaterial, value: number) => Promise<void>;
    updateOpeningStock: (material: PaverMaterial, quantity: number, price: number) => Promise<void>;
    updateOpeningUnitStock: (quantity: number, value: number) => Promise<void>;
    updateOpeningBrickStock: (quantity: number, value: number) => Promise<void>;  // Alias for compatibility with shared components
    updateCompanyProfile: (profile: Partial<PaverCompanyProfile>) => Promise<boolean>;
    addPurchase: (purchase: Omit<PaverPurchase, 'id' | 'payments' | 'paymentStatus'>) => Promise<boolean>;
    updatePurchase: (purchase: PaverPurchase) => Promise<boolean>;
    deletePurchases: (ids: string[]) => Promise<void>;
    addProductionRun: (run: Omit<PaverProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>, materialLedgers: PaverMaterialLedgers) => Promise<void>;
    updateProductionRun: (run: Pick<PaverProductionRun, 'id' | 'date' | 'unitsProduced' | 'recipeUsed'>, materialLedgers: PaverMaterialLedgers, assignedWorkers?: PaverAssignedWorker[]) => Promise<void>;
    deleteProductionRuns: (ids: string[]) => Promise<void>;
    addSale: (sale: Omit<PaverSale, 'id' | 'paymentStatus' | 'payments' | 'cogs'> & { labourType?: PaverLabourType; pieceRate?: number; assignedWorkers?: PaverAssignedWorker[]; vehicleId?: string; driverId?: string; previousBalance?: number; }) => Promise<void>;
    updateSale: (sale: PaverSale) => Promise<void>;
    deleteSales: (ids: string[]) => Promise<void>;
    addMultipleSales: (sales: Partial<Omit<PaverSale, 'id' | 'paymentStatus' | 'payments' | 'cogs'>>[]) => { imported: number, skipped: number };
    addExpense: (expense: Omit<PaverExpense, 'id'>) => Promise<void>;
    updateExpense: (expense: PaverExpense) => Promise<void>;
    deleteExpenses: (ids: string[]) => Promise<void>;
    addVendor: (vendor: Omit<PaverVendor, 'id'>) => Promise<void>;
    updateVendor: (vendor: PaverVendor) => Promise<void>;
    deleteVendors: (ids: string[]) => Promise<void>;
    
    addWorkerGroup: (group: Omit<PaverWorkerGroup, 'id' | 'createdAt'>) => Promise<void>;
    updateWorkerGroup: (group: PaverWorkerGroup) => Promise<void>;
    deleteWorkerGroups: (ids: string[]) => Promise<void>;
    assignWorkersToGroup: (groupId: string, workerIds: string[]) => Promise<void>;
    addWorker: (worker: Omit<PaverWorker, 'id' | 'workerId' | 'createdAt'>) => Promise<string>;
    updateWorker: (worker: PaverWorker) => Promise<void>;
    deleteWorkers: (ids: string[]) => Promise<void>;

    addWorkerAdvance: (advance: Omit<PaverWorkerAdvance, 'id'>) => Promise<void>;
    getWorkerAdvances: (workerId: string) => Promise<PaverWorkerAdvance[]>;
    getWorkerAdvanceBalance: (workerId: string) => Promise<number>;

    getWorkerSalaryDetails: (workerId: string) => Promise<PaverWorkerSalaryBreakdown | null>;

    upsertAttendanceRecord: (record: Partial<PaverAttendanceRecord> & { date: string; workerId: string; source: PaverAttendanceSource; }) => Promise<void>;
    deleteAttendanceRecords: (ids: string[]) => Promise<void>;
    addVendorPayment: (payment: Omit<PaverVendorPayment, 'id'>) => Promise<void>;
    deleteVendorPayments: (ids: string[]) => Promise<void>;
    addPaymentToPurchase: (purchaseId: string, payment: Omit<PaverPurchasePayment, 'id' | 'purchaseId'>) => Promise<boolean>;
    deletePaymentFromPurchase: (purchaseId: string, paymentId: string) => Promise<boolean>;
    addPaymentToSale: (saleId: string, payment: Omit<PaverPayment, 'id'>) => Promise<void>;
    deletePaymentFromSale: (saleId: string, paymentId: string) => Promise<void>;
    markSaleAsPaid: (saleId: string) => Promise<void>;
    markSaleAsUnpaid: (saleId: string) => Promise<void>;
    
    addSalaryRecord: (record: Omit<PaverSalaryRecord, 'id' | 'workers'>) => Promise<void>;
    getSalaryRecordsByDate: (date: string) => Promise<PaverSalaryRecord[]>;
    getSalaryRecordsForWorker: (workerId: string) => Promise<PaverSalaryRecord[]>; 
    updateSalaryRecordLocal: (id: string, updates: Partial<PaverSalaryRecord>) => Promise<void>;
    deleteSalaryRecordLocal: (id: string) => Promise<boolean>; 

    addVehicle: (vehicle: Omit<PaverVehicle, 'id'>) => Promise<void>;
    updateVehicle: (vehicle: PaverVehicle) => Promise<void>;
    deleteVehicles: (ids: string[]) => Promise<void>;

    clearData: () => void;
    loadSeedData: () => void;
    addCustomExpenseCategory: (category: string) => void;
    updateCustomExpenseCategory: (oldCategory: string, newCategory: string) => void;
    deleteExpenseCategory: (category: string) => void;
    addMaterial: (material: string) => void;
    updateMaterial: (oldMaterial: string, newMaterial: string) => void;
    deleteMaterial: (material: string) => void;

    addMultiplePurchases: (purchases: Partial<Omit<PaverPurchase, 'id'>>[]) => { imported: number, skipped: number };
    addMultipleProductionRuns: (runs: Partial<Omit<PaverProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>>[]) => { imported: number, skipped: number };
    addMultipleExpenses: (expenses: Partial<Omit<PaverExpense, 'id'>>[]) => { imported: number, skipped: number };
    addMultipleVendors: (vendors: Partial<Omit<PaverVendor, 'id'>>[]) => { imported: number, skipped: number };
    
    importUnifiedStockRegister: (data: any[]) => Promise<{ sales: number, production: number, openingUpdated: boolean }>;

    saveInvoice: (invoiceDetails: PaverInvoiceDetails, saleId: string) => Promise<string | null>;
    getInvoicesForSale: (saleId: string) => Promise<PaverInvoiceDetails[]>; 
    logInvoiceAction: (invoiceId: string, action: string, oldValue?: any, newValue?: any) => void;

    undoStack: PaverUndoableAction[];
    undoLastAction: () => void;
    canUndo: boolean;
    redoStack: PaverUndoableAction[];
    redoLastAction: () => void;
    canRedo: boolean;
}

export type PaverSearchableItemType = 'Purchase' | 'Production' | 'Sale' | 'Expense' | 'Vendor' | 'Worker';

export interface PaverSearchableItem {
    id: string;
    type: PaverSearchableItemType;
    title: string;
    description: string;
    date?: string;
    navigateTo: PaverPage;
    original: PaverPurchase | PaverProductionRun | PaverSale | PaverExpense | PaverVendor | PaverWorker;
}

export interface PaverSearchResultGroup {
    category: string;
    items: PaverSearchableItem[];
}
