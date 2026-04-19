/**
 * GENERAL (ALL) TAB - TYPES & UTILITIES
 * 
 * Defines shared types and aggregation structures for the cross-business General tab
 */

export type BusinessType = 'flyash' | 'paver' | 'contract';

/**
 * Aggregated data item wrapper - adds business metadata to any item
 */
export interface AggregatedItem<T> {
    id: string;
    business: BusinessType;
    data: T;
    createdAt?: string;
}

/**
 * Global Vendors - Shared across all businesses
 */
export interface GlobalVendor {
    id: string;
    name: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
    paymentTerms?: string;
    openingBalance?: number;
    createdAt?: string;
    updatedAt?: string;
}

/**
 * Aggregated Workers View
 */
export interface AggregatedWorker<T = any> {
    id: string;
    business: BusinessType;
    data: T; // Worker from respective business
}

/**
 * Aggregated Vehicles View
 */
export interface AggregatedVehicle<T = any> {
    id: string;
    business: BusinessType;
    data: T; // Vehicle from respective business
}

/**
 * Aggregated Expenses View
 */
export interface AggregatedExpense<T = any> {
    id: string;
    business: BusinessType;
    date: string;
    title: string;
    amount: number;
    category: string;
    data: T; // Raw expense data
}

/**
 * Aggregated Vendor Payments (across all businesses)
 */
export interface AggregatedVendorPayment<T = any> {
    id: string;
    business: BusinessType;
    vendorId: string;
    vendorName: string;
    date: string;
    amount: number;
    mode: string;
    data: T; // Raw payment data
}

/**
 * Vendor Payment Summary (for all businesses combined)
 */
export interface VendorPaymentSummary {
    vendorId: string;
    vendorName: string;
    totalPending: number;
    totalPaid: number;
    totalInvoiced: number;
    lastPaymentDate?: string;
    businessSplitdown: {
        business: BusinessType;
        pending: number;
        paid: number;
    }[];
}

/**
 * General Tab State Indicator
 */
export interface GeneralTabState {
    selectedVendor: string | null;
    filterBusiness: BusinessType | 'all'; // Filter by business
    sortBy: 'date' | 'name' | 'amount';
    sortOrder: 'asc' | 'desc';
}

/**
 * Aggregated Equipment / Plant & Machinery
 */
export interface AggregatedEquipment {
    id: string;
    business: BusinessType;
    name: string;
    type?: string;
    owner?: string;
    costPerHour?: number;
    data: any;
}

/**
 * Aggregated Document / Attachment
 */
export interface AggregatedDocument {
    id: string;
    business: BusinessType;
    documentName: string;
    category?: string;
    fileType?: string;
    uploadedAt?: string;
    notes?: string;
    data: any;
}

/**
 * Aggregated Transport / Vehicle Log
 */
export interface AggregatedTransportLog {
    id: string;
    business: BusinessType;
    vehicleName: string;
    date: string;
    totalHours?: number;
    totalCost: number;
    notes?: string;
    data: any;
}

/**
 * Business Summary for Dashboard
 */
export interface BusinessSummary {
    business: BusinessType;
    label: string;
    totalSales: number;
    totalExpenses: number;
    totalPurchases: number;
    netProfit: number;
}
