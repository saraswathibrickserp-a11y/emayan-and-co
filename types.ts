import type React from 'react';


export type Material = string;

export type Recipe = Record<Material, number>;

export interface OpeningStockItem {
    quantity: number;
    price: number;
}

export type OpeningStock = Record<Material, OpeningStockItem>;

export interface Vendor {
    id: string;
    name: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
    paymentTerms?: string;
    openingBalance?: number; 
}

export interface PurchasePayment {
    id: string;
    purchaseId: string;
    date: string;
    amount: number;
    mode: PaymentMode;
    notes?: string;
}

export interface VendorPayment {
    id: string;
    vendorId: string;
    date: string;
    amount: number;
    mode: PaymentMode;
    notes?: string;
}

export interface Purchase {
    id: string;
    date: string;
    material: Material;
    quantity: number;
    unit?: string;
    amount: number;
    vendorId?: string;
    paymentStatus: PaymentStatus;
    payments: PurchasePayment[];
}

export interface ProductionMaterialConsumption {
    quantityUsed: number;
    costOfUsage: number;
    avgCostAtTime: number;
}

export interface AssignedWorker { 
    worker_id: string;
    worker_name: string;
    group_id: string;
    group_name: string;
}

export interface ProductionRun {
    id:string;
    date: string;
    bricksProduced: number;
    recipeUsed: Recipe;
    materialConsumption: Record<Material, ProductionMaterialConsumption>;
    totalMaterialCost: number;
    assignedWorkers?: AssignedWorker[]; 
}

export type PaymentMode = 'Cash' | 'Bank Transfer' | 'UPI' | 'Cheque' | 'Other';
export const PAYMENT_MODES: PaymentMode[] = ['Cash', 'Bank Transfer', 'UPI', 'Cheque', 'Other'];


export interface Payment {
    id: string;
    date: string;
    amount: number;
    mode: PaymentMode;
    notes?: string;
}

export type PaymentStatus = 'Paid' | 'Unpaid' | 'Partially Paid';

export interface InvoiceLineItem {
    description: string;
    hsnCode: string;
    quantity: number;
    rate: number;
    amount: number;
}

export interface InvoiceSettings {
    accentColor: string; 
    fontFamily: string;
    notes?: string;
    terms?: string;
    logo?: string; 
    headerTitle?: string;
}

export interface InvoiceDetails {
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
    companyDetails: CompanyProfile;
    lineItems: InvoiceLineItem[];
    settings?: InvoiceSettings; 
    watermark?: string; 
    payments?: Payment[];
}

export interface Invoice {
    id: string;
    saleId: string;
    billNo: string;
    invoiceDate: string;
    invoiceData: InvoiceDetails;
    gstData: { type: string; rate: number };
    totals: { taxable: number; tax: number; grandTotal: number };
    createdAt: string;
}

export interface InvoiceAuditLog {
    id: string;
    invoiceId: string;
    action: 'generated' | 'edited' | 'exported';
    oldValue?: any;
    newValue?: any;
    timestamp: string;
    userId: string;
}

export type LabourType = 'Loading & Unloading' | 'Loading' | 'Unloading' | 'Crane' | 'Nil';

export interface Vehicle {
    id: string;
    vehicleNumber: string;
    vehicleType?: string;
    ownerName?: string;
}

export interface Sale {
    id: string;
    date: string;
    particulars: string;
    billNo: string;
    bricksSold?: number;
    pricePerBrick?: number;
    amount: number;
    previousBalance?: number; 
    paymentStatus: PaymentStatus;
    payments: Payment[];
    cogs?: number;
    materialCogs?: number;
    overheadCogs?: number;
    invoice?: InvoiceDetails; 
    labourType?: LabourType; 
    pieceRate?: number; 
    assignedWorkers?: AssignedWorker[]; 
    vehicleId?: string;
    driverId?: string;
}

export type ExpenseCategory = 'Snacks' | 'Current Bill' | 'Workers Salary' | 'Lorry Drivers Salary' | 'Lorry Rent' | 'Worker’s Transport Fare' | 'Brick Damage' | 'Others';

export interface Expense {
    id: string;
    date: string;
    title: string;
    category: string;
    amount: number;
    notes?: string;
    damagedBricks?: number;
}

export interface ActivityLogEntry {
    id: string;
    timestamp: string;
    type: 'Purchase' | 'Production' | 'Sale' | 'Expense' | 'Settings' | 'Opening Stock' | 'System' | 'Payment' | 'Worker' | 'Attendance' | 'Salary Payout';
    description: string;
    details: object;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Half Day' | 'Load' | 'Production' | 'Loading' | 'Unloading' | 'Loading & Unloading' | 'Crane';
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['Present', 'Absent', 'Half Day', 'Load', 'Production', 'Loading', 'Unloading', 'Loading & Unloading', 'Crane'];

export type AttendanceSource = 'Production' | 'Sales' | 'Manual' | 'System';

export interface AttendanceRecord {
    id: string;
    date: string; 
    workerId: string;
    status: AttendanceStatus;
    otHours?: number;
    notes?: string;
    source: AttendanceSource; 
    sourceRefId?: string | null; 
}

export type WorkerStatus = 'ACTIVE' | 'INACTIVE';
export type SalaryMode = 'REGULAR' | 'PIECE_RATE';

export interface WorkerGroup {
    id: string;
    groupName: string;
    salaryMode: SalaryMode;
    dailyWage?: number; 
    pieceRate?: number; 
    pieceUnit?: string; 
    createdAt: string;
}

export interface Worker {
    id: string;
    workerId: string; 
    name: string;
    mobile?: string;
    address?: string;
    groupId?: string; 
    joiningDate: string;
    status: WorkerStatus;
    openingAdvance: number;
    salaryMode: SalaryMode; 
    dailyWage: number; 
    pieceRate: number; 
    createdAt: string;
    designation?: string; 
}

export interface WorkerAdvance {
    id: string;
    workerId: string;
    date: string;
    amount: number;
    notes?: string;
}

export interface SalaryRecord {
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

export interface CompanyProfile {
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

export interface AppState {
    materials: string[];
    recipe: Recipe;
    openingStock: OpeningStock;
    purchases: Purchase[];
    productionRuns: ProductionRun[];
    sales: Sale[];
    expenses: Expense[];
    vendors: Vendor[];
    vendorPayments: VendorPayment[];
    workers: Worker[];
    workerGroups: WorkerGroup[];
    workerAdvances: WorkerAdvance[]; 
    attendanceRecords: AttendanceRecord[];
    salaryRecords: SalaryRecord[];
    activityLog: ActivityLogEntry[];
    customExpenseCategories: string[];
    deletedDefaultCategories: string[];
    vehicles: Vehicle[];
    settings: {
        companyProfile: CompanyProfile;
        openingBrickStock: number;
        openingBrickValue: number;
        openingBrickStockLastUpdated?: string;
    };
}

export interface MaterialLedger {
    totalQuantity: number;
    totalValue: number;
    avgCost: number;
}

export type MaterialLedgers = Record<Material, MaterialLedger>;

export interface FinishedGoods {
    produced: number;
    sold: number;
    damaged: number;
    balance: number;
    avgCostPerBrick: number;
    stockValue: number;
}

export type Page = 'General (All)' | 'Dashboard' | 'Inventory (Purchases)' | 'Production' | 'Sales' | 'Expenses' | 'Vendors' | 'Workers' | 'Attendance' | 'Settings';

export interface DateRange {
    start: string;
    end: string;
}

export interface PnlSummary {
    totalRevenue: number;
    totalMaterialCost: number;
    totalExpenses: number;
    netProfit: number;
    bricksSold: number;
}

export type UndoableActionType = 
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
    | 'UPDATE_OPENING_BRICK_STOCK'
    | 'UPDATE_COMPANY_PROFILE'
    | 'ADD_PAYMENT_TO_SALE'
    | 'MARK_SALE_AS_PAID' | 'MARK_SALE_AS_UNPAID'
    | 'ADD_PAYMENT_TO_PURCHASE' | 'DELETE_PAYMENT_FROM_PURCHASE'
    | 'CLEAR_DATA'
    | 'ADD_CUSTOM_EXPENSE_CATEGORY' | 'UPDATE_CUSTOM_EXPENSE_CATEGORY' | 'DELETE_EXPENSE_CATEGORY'
    | 'ADD_MATERIAL' | 'UPDATE_MATERIAL' | 'DELETE_MATERIAL'
    | 'DELETE_SALARY_RECORD'
    | 'ADD_WORKER_ADVANCE' | 'ADD_WORKER_SALARY_PAYMENT'; 

export interface UndoableAction {
    id: string;
    timestamp: string;
    type: UndoableActionType;
    payload: {
        previousState: Partial<AppState>; 
        newState: Partial<AppState>;
    };
    description: string;
}

export interface AttendanceContribution { 
    date: string;
    status: AttendanceStatus;
    daysCounted: number;
    dailyWage: number;
    amount: number;
    notes?: string;
}
export interface ProductionContribution {
    date: string;
    batchId: string;
    bricksProduced: number;
    ratePerUnit: number; 
    unitType: string; 
    amount: number;
}

export interface SalesContribution {
    date: string;
    saleRef: string; 
    workType: LabourType;
    bricksInSale: number;
    ratePerBrick: number;
    amount: number;
}

export interface WorkerSalaryBreakdown {
    worker: Worker;
    group: WorkerGroup | null;
    totalAttendanceEarnings: number;
    attendanceContributions: AttendanceContribution[];
    totalProductionSalary: number;
    productionContributions: ProductionContribution[];
    totalSalesSalary: number;
    salesContributions: SalesContribution[];
    totalPotentialGrossEarnings: number; 
    currentUnpaidGrossEarnings: number; 
    advanceBalance: number;
    netPayable: number;
    lastPaymentDate: string | null;
    salaryPaymentHistory: SalaryRecord[];
}


export interface AppStateHook {
    state: AppState;
    setState: React.Dispatch<React.SetStateAction<AppState>>;
    updateRecipe: (material: Material, value: number) => Promise<void>;
    updateOpeningStock: (material: Material, quantity: number, price: number) => Promise<void>;
    updateOpeningBrickStock: (quantity: number, value: number) => Promise<void>;
    updateCompanyProfile: (profile: Partial<CompanyProfile>) => Promise<boolean>;
    addPurchase: (purchase: Omit<Purchase, 'id' | 'payments' | 'paymentStatus'>) => Promise<boolean>;
    updatePurchase: (purchase: Purchase) => Promise<boolean>;
    deletePurchases: (ids: string[]) => Promise<void>;
    addProductionRun: (run: Omit<ProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>, materialLedgers: MaterialLedgers) => Promise<void>;
    updateProductionRun: (run: Pick<ProductionRun, 'id' | 'date' | 'bricksProduced' | 'recipeUsed'>, materialLedgers: MaterialLedgers, assignedWorkers?: AssignedWorker[]) => Promise<void>;
    deleteProductionRuns: (ids: string[]) => Promise<void>;
    addSale: (sale: Omit<Sale, 'id' | 'paymentStatus' | 'payments' | 'cogs'> & { labourType?: LabourType; pieceRate?: number; assignedWorkers?: AssignedWorker[]; vehicleId?: string; driverId?: string; previousBalance?: number; }) => Promise<void>;
    updateSale: (sale: Sale) => Promise<void>;
    deleteSales: (ids: string[]) => Promise<void>;
    addMultipleSales: (sales: Partial<Omit<Sale, 'id' | 'paymentStatus' | 'payments' | 'cogs'>>[]) => { imported: number, skipped: number };
    addExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
    updateExpense: (expense: Expense) => Promise<void>;
    deleteExpenses: (ids: string[]) => Promise<void>;
    addVendor: (vendor: Omit<Vendor, 'id'>) => Promise<void>;
    updateVendor: (vendor: Vendor) => Promise<void>;
    deleteVendors: (ids: string[]) => Promise<void>;
    
    addWorkerGroup: (group: Omit<WorkerGroup, 'id' | 'createdAt'>) => Promise<void>;
    updateWorkerGroup: (group: WorkerGroup) => Promise<void>;
    deleteWorkerGroups: (ids: string[]) => Promise<void>;
    assignWorkersToGroup: (groupId: string, workerIds: string[]) => Promise<void>;
    addWorker: (worker: Omit<Worker, 'id' | 'workerId' | 'createdAt'>) => Promise<string>;
    updateWorker: (worker: Worker) => Promise<void>;
    deleteWorkers: (ids: string[]) => Promise<void>;

    addWorkerAdvance: (advance: Omit<WorkerAdvance, 'id'>) => Promise<void>;
    getWorkerAdvances: (workerId: string) => Promise<WorkerAdvance[]>;
    getWorkerAdvanceBalance: (workerId: string) => Promise<number>;

    getWorkerSalaryDetails: (workerId: string) => Promise<WorkerSalaryBreakdown | null>;

    upsertAttendanceRecord: (record: Partial<AttendanceRecord> & { date: string; workerId: string; source: AttendanceSource; }) => Promise<void>;
    deleteAttendanceRecords: (ids: string[]) => Promise<void>;
    addVendorPayment: (payment: Omit<VendorPayment, 'id'>) => Promise<void>;
    deleteVendorPayments: (ids: string[]) => Promise<void>;
    addPaymentToPurchase: (purchaseId: string, payment: Omit<PurchasePayment, 'id' | 'purchaseId'>) => Promise<boolean>;
    deletePaymentFromPurchase: (purchaseId: string, paymentId: string) => Promise<boolean>;
    addPaymentToSale: (saleId: string, payment: Omit<Payment, 'id'>) => Promise<void>;
    deletePaymentFromSale: (saleId: string, paymentId: string) => Promise<void>;
    markSaleAsPaid: (saleId: string) => Promise<void>;
    markSaleAsUnpaid: (saleId: string) => Promise<void>;
    
    addSalaryRecord: (record: Omit<SalaryRecord, 'id' | 'workers'>) => Promise<void>;
    getSalaryRecordsByDate: (date: string) => Promise<SalaryRecord[]>;
    getSalaryRecordsForWorker: (workerId: string) => Promise<SalaryRecord[]>; 
    updateSalaryRecordLocal: (id: string, updates: Partial<SalaryRecord>) => Promise<void>;
    deleteSalaryRecordLocal: (id: string) => Promise<boolean>; 

    addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Promise<void>;
    updateVehicle: (vehicle: Vehicle) => Promise<void>;
    deleteVehicles: (ids: string[]) => Promise<void>;

    clearData: () => void;
    loadSeedData: () => void;
    addCustomExpenseCategory: (category: string) => void;
    updateCustomExpenseCategory: (oldCategory: string, newCategory: string) => void;
    deleteExpenseCategory: (category: string) => void;
    addMaterial: (material: string) => void;
    updateMaterial: (oldMaterial: string, newMaterial: string) => void;
    deleteMaterial: (material: string) => void;

    addMultiplePurchases: (purchases: Partial<Omit<Purchase, 'id'>>[]) => { imported: number, skipped: number };
    addMultipleProductionRuns: (runs: Partial<Omit<ProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>>[]) => { imported: number, skipped: number };
    addMultipleExpenses: (expenses: Partial<Omit<Expense, 'id'>>[]) => { imported: number, skipped: number };
    addMultipleVendors: (vendors: Partial<Omit<Vendor, 'id'>>[]) => { imported: number, skipped: number };
    
    importUnifiedStockRegister: (data: any[]) => Promise<{ sales: number, production: number, openingUpdated: boolean }>;

    saveInvoice: (invoiceDetails: InvoiceDetails, saleId: string) => Promise<string | null>;
    getInvoicesForSale: (saleId: string) => Promise<InvoiceDetails[]>; 
    logInvoiceAction: (invoiceId: string, action: string, oldValue?: any, newValue?: any) => void;

    undoStack: UndoableAction[];
    undoLastAction: () => void;
    canUndo: boolean;
    redoStack: UndoableAction[];
    redoLastAction: () => void;
    canRedo: boolean;
}

export type SearchableItemType = 'Purchase' | 'Production' | 'Sale' | 'Expense' | 'Vendor' | 'Worker';

export interface SearchableItem {
    id: string;
    type: SearchableItemType;
    title: string;
    description: string;
    date?: string;
    navigateTo: Page;
    original: Purchase | ProductionRun | Sale | Expense | Vendor | Worker;
}

export interface SearchResultGroup {
    category: string;
    items: SearchableItem[];
}