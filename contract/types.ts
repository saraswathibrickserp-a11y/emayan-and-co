export type GovPage = 'Dashboard' | 'Projects' | 'Vendors' | 'Supervisors';
export type ProjectTab = 'Overview' | 'Ledger' | 'Materials' | 'Plant / Equipment' | 'Plant Expense' | 'Vehicles' | 'Other Expenses' | 'Bills' | 'Commission' | 'Documents' | 'Reports' | 'Profit & Loss';

export enum ProjectStatus { ACTIVE = 'Active', COMPLETED = 'Completed', ON_HOLD = 'On Hold', DRAFT = 'Draft' }
export enum BillStatus { PAID = 'Paid', APPROVED = 'Approved', PARTLY_PAID = 'Partially Paid', SUBMITTED = 'Submitted', PENDING = 'Pending' }
export enum CommissionStatus { PAID = 'Paid', PENDING = 'Pending' }
export enum CommissionType { FIXED = 'Fixed', PERCENTAGE = 'Percentage' }
export enum LedgerStatus { DRAFT = 'Draft', APPROVED = 'Approved' }
export enum PaymentMode { CASH = 'Cash', BANK = 'Bank Transfer', UPI = 'UPI', CHEQUE = 'Cheque', OTHER = 'Other' }
export enum EquipmentOwner { COMPANY = 'Company', VENDOR = 'Vendor' }
export enum VehicleOwner { OWN = 'Own', RENTED = 'Rented' }
export enum AttachmentOwner { PROJECT = 'Project', BILL = 'Bill', LEDGER = 'Ledger' }
export enum InventoryReason { PURCHASE = 'Purchase', CONSUMPTION = 'Consumption', DAMAGE = 'Damage', ADJUSTMENT = 'Adjustment', RETURN = 'Return' }

export interface Project {
    id: string;
    name: string;
    contract_number: string;
    department?: string;
    location: string;
    start_date: string;
    end_date: string;
    status: ProjectStatus;
    contract_estimate: number;
    total_length_km?: number;
    notes?: string;
    vendor_ids: string[];
    supervisor_ids: string[];
    created_at: string;
    updated_at: string;
}

export interface Supervisor {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface Vendor {
    id: string;
    vendor_name: string;
    contact_person?: string;
    phone_number?: string;
    email?: string;
    address?: string;
    service_type?: string;
    gst_number?: string;
    pan_number?: string;
    notes?: string;
    created_at?: string;
    updated_at?: string;
}

export interface Ledger {
    id: string;
    project_id: string;
    supervisor_id?: string;
    date: string;
    opening_balance: number;
    credit: number;
    total_credit: number;
    expenses_total: number;
    cost: number;
    closing_balance: number;
    status: LedgerStatus;
    notes?: string;
    created_by: string;
    created_at: string;
    updated_at: string;
}

export interface LedgerExpense {
    id: string;
    ledger_id: string;
    category: string;
    title: string;
    amount: number;
    date: string;
    created_at: string;
    updated_at: string;
}

export interface MaterialMaster {
    id: string;
    name: string;
    default_unit: string;
    default_price: number;
    reorder_threshold: number;
    created_at: string;
    updated_at: string;
}

export interface MaterialPurchase {
    id: string;
    project_id: string;
    date: string;
    supplier_id: string;
    material_id: string;
    quantity: number;
    unit: string;
    price_per_unit: number;
    total_price: number;
    vehicle_rent: number;
    other_charges: number;
    total_expenses: number;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface Plant {
    id: string;
    name: string;
    code: string;
    type: string;
    owner: EquipmentOwner;
    cost_per_hour: number;
    maintenance_interval_hours: number;
    last_maintenance_hours: number;
    assigned_project_id?: string;
    vendor_id?: string;
    created_at: string;
    updated_at: string;
}

export interface PlantLog {
    id: string;
    project_id: string;
    plant_id: string;
    date: string;
    start_reading: number;
    end_reading: number;
    total_hours: number;
    cost_per_hour: number;
    total_cost: number;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface PlantExpense {
    id: string;
    project_id: string;
    date: string;
    particulars: string;
    amount: number;
    details?: string;
    created_at: string;
    updated_at: string;
}

export interface VehicleMaster {
    id: string;
    name: string;
    reg_number: string;
    owner_type: VehicleOwner;
    default_cost_per_hour: number;
    created_at: string;
    updated_at: string;
}

export interface VehicleLog {
    id: string;
    project_id: string;
    vehicle_type: VehicleOwner;
    vehicle_id?: string;
    vendor_id?: string;
    vehicle_name: string;
    date: string;
    start_reading: number;
    end_reading: number;
    total_hours: number;
    cost_per_hour: number;
    total_cost: number;
    advance_paid?: number;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface OtherExpense {
    id: string;
    project_id: string;
    date: string;
    particulars: string;
    category: string;
    amount: number;
    vendor_id?: string;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface Deduction {
    id: string;
    name: string;
    amount: number;
}

export interface BillPayment {
    id: string;
    date: string;
    amount: number;
    notes?: string;
}

export interface Bill {
    id: string;
    project_id: string;
    bill_number: string;
    bill_type: string;
    bill_date: string;
    work_description: string;
    bill_amount: number;
    net_payable_amount: number;
    deductions: Deduction[];
    payment_status: BillStatus;
    payments: BillPayment[];
    attachment_ids: string[];
    remarks?: string;
    created_at: string;
    updated_at: string;
}

export interface Commission {
    id: string;
    project_id: string;
    date: string;
    person_name: string;
    role: string;
    commission_type: CommissionType;
    description: string;
    amount: number;
    status: CommissionStatus;
    paid_date?: string;
    payment_mode?: PaymentMode;
    created_at: string;
    updated_at: string;
}

export interface Attachment {
    id: string;
    project_id: string;
    owner_type: AttachmentOwner;
    owner_id: string;
    file_content: string;
    file_type: string;
    document_name: string;
    category: string;
    notes?: string;
    metadata?: any;
    uploaded_at: string;
    uploaded_by?: string;
}

export interface Person {
    id: string;
    name: string;
    role: string;
}

export interface InventoryMovement {
    id: string;
    project_id: string;
    material_id: string;
    date: string;
    qty_in: number;
    qty_out: number;
    unit: string;
    reason: InventoryReason;
    reference: string;
    created_at: string;
}

export interface AuditLogEntry {
    id: string;
    timestamp: string;
    table_name: string;
    user_id: string;
    action: string;
    new_value?: any;
}

export interface UndoLogEntry {
    id: string;
    batch_id: string;
    timestamp: string;
    action_type: 'INSERT' | 'UPDATE' | 'DELETE';
    table_name: string;
    record_id: string;
    previous_data: any;
    new_data: any;
    is_undone: boolean;
}

export interface MasterExpenseItem {
    id: string;
    source: 'Site Ledger' | 'Material' | 'Plant' | 'Plant Expense' | 'Vehicle' | 'Other' | 'Commission';
    date: string;
    title: string;
    category: string;
    amount: number;
    supervisor?: string;
    originalRef?: any;
}

export interface GovSiteState {
    projects: Project[];
    supervisors: Supervisor[];
    vendors: Vendor[];
    ledgers: Ledger[];
    ledger_expenses: LedgerExpense[];
    material_master: MaterialMaster[];
    material_purchases: MaterialPurchase[];
    plant: Plant[];
    plant_logs: PlantLog[];
    plant_expenses: PlantExpense[];
    vehicle_master: VehicleMaster[];
    vehicle_logs: VehicleLog[];
    other_expenses: OtherExpense[];
    bills: Bill[];
    commissions: Commission[];
    attachments: Attachment[];
    people: Person[];
    inventory_movements: InventoryMovement[];
    audit_log: AuditLogEntry[];
    undo_redo_log: UndoLogEntry[];
    ledger_expense_categories: string[];
    other_expense_categories: string[];
}

export interface SearchableItem {
    id: string;
    type: string;
    title: string;
    description: string;
    page: GovPage;
    projectId?: string;
    projectTab?: ProjectTab;
    date?: string;
    original: any;
}

export interface SearchResultGroup {
    category: string;
    items: SearchableItem[];
}

export interface GovAppStateHook {
    state: GovSiteState;
    // Actions
    addProject: (p: Omit<Project, 'id' | 'created_at' | 'updated_at' | 'vendor_ids' | 'supervisor_ids'>) => void;
    updateProject: (p: Project) => void;
    deleteProjects: (ids: string[]) => void;
    
    addSupervisor: (s: Omit<Supervisor, 'id' | 'created_at' | 'updated_at'>) => void;
    updateSupervisor: (s: Supervisor) => void;
    deleteSupervisors: (ids: string[]) => void;
    linkSupervisorsToProject: (projectId: string, supervisorIds: string[]) => void;
    unlinkSupervisorFromProject: (projectId: string, supervisorId: string) => void;

    addVendor: (v: Omit<Vendor, 'id' | 'created_at' | 'updated_at'>) => void;
    updateVendor: (v: Vendor) => void;
    deleteVendors: (ids: string[]) => void;
    addMultipleVendors: (vendors: any[]) => { imported: number, skipped: number };
    linkVendorsToProject: (projectId: string, vendorIds: string[]) => void;
    unlinkVendorFromProject: (projectId: string, vendorId: string) => void;
    addVendorAndLinkToProject: (vendorData: any, projectId: string) => void;

    addLedger: (ledgerData: any, expenses: any[]) => Promise<void>;
    updateLedger: (ledgerData: Ledger, expenses: any[]) => Promise<void>;
    upsertLedger: (ledgerData: Partial<Ledger> & { project_id: string; date: string }, expenses: any[]) => Promise<void>;
    deleteLedgers: (ids: string[]) => void;
    
    addMaterialPurchase: (data: any) => void;
    updateMaterialPurchase: (data: any) => void;
    deleteMaterialPurchases: (ids: string[]) => void;
    
    addPlant: (data: any) => void;
    updatePlant: (data: any) => void;
    deletePlant: (ids: string[]) => void;
    addPlantLog: (data: any) => void;
    updatePlantLog: (data: any) => void;
    deletePlantLogs: (ids: string[]) => void;
    addPlantExpenses: (expenses: any[]) => void;
    updatePlantExpense: (expense: any) => void;
    deletePlantExpenses: (ids: string[]) => void;

    addVehicleMaster: (data: any) => void;
    updateVehicleMaster: (data: any) => void;
    deleteVehicleMaster: (ids: string[]) => void;
    addVehicleLogs: (logs: any[]) => void;
    updateVehicleLog: (log: any) => void;
    deleteVehicleLogs: (ids: string[]) => void;

    addOtherExpense: (data: any) => void;
    updateOtherExpense: (data: any) => void;
    deleteOtherExpenses: (ids: string[]) => void;
    addMultipleOtherExpenses: (expenses: any[]) => void;

    addBill: (data: any, attachments: any[]) => void;
    updateBill: (data: any, attachments: any[]) => void;
    deleteBills: (ids: string[]) => void;
    addPaymentToBill: (billId: string, payment: any) => void;

    addCommission: (data: any) => void;
    updateCommission: (data: any) => void;
    deleteCommissions: (ids: string[]) => void;

    addDocuments: (docs: any[]) => void;
    updateDocument: (doc: any) => void;
    deleteDocument: (id: string) => void;

    addPerson: (data: any) => void;
    updatePerson: (data: any) => void;
    deletePeople: (ids: string[]) => void;

    // Categories
    addLedgerExpenseCategory: (c: string) => void;
    updateLedgerExpenseCategory: (o: string, n: string) => void;
    deleteLedgerExpenseCategory: (c: string) => void;
    addOtherExpenseCategory: (c: string) => void;
    updateOtherExpenseCategory: (o: string, n: string) => void;
    deleteOtherExpenseCategory: (c: string) => void;
    addMaterialMaster: (data: any) => void;
    updateMaterialMaster: (data: any) => void;
    deleteMaterialMasters: (ids: string[]) => void;

    // Utils
    loadSeedData: () => void;
    getProjectFinancialSummary: (projectId: string) => any;
    getPNLDataForProject: (projectId: string, startDate: string, endDate: string) => any;
    getLastClosingBalanceForSupervisor: (supervisorId: string, beforeDate?: string) => { amount: number, date: string, project_id: string } | null;
    
    // Undo/Redo
    undoLastAction: () => Promise<void>;
    redoLastAction: () => Promise<void>;
}