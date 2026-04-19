# Vendor Management System - Implementation Guide

## Overview
The Vendor Management System is a comprehensive solution for tracking vendor financial data across all businesses (Flyash, Paver, Contract). It provides detailed ledger views, transaction history, payment tracking, and export capabilities.

## Components

### 1. VendorDetailDrawer (`components/VendorDetailDrawer.tsx`)
A full-featured drawer component that displays comprehensive vendor information and financial data.

**Features:**
- **Three Tab Interface:**
  - **Overview Tab**: Displays basic vendor information and financial summary with business breakdown
  - **Transactions Tab**: Shows complete transaction history with advanced filtering options
  - **Documents Tab**: Placeholder for future document management (invoices, bills, receipts)

- **Responsive Design:**
  - Drawer slides in from the right side
  - Full-width on mobile, sidebar on desktop
  - Dark mode support with proper color theming
  - Smooth transitions and animations

**Key Properties:**
```typescript
interface VendorDetailDrawerProps {
    isOpen: boolean;          // Control drawer visibility
    onClose: () => void;      // Callback when drawer closes
    vendor: GlobalVendor;     // Vendor data to display
    summary: VendorLedgerSummary;  // Financial summary
    transactions: VendorTransaction[];  // Transaction history
}
```

### 2. VendorLedgerView (`components/VendorLedgerView.tsx`)
The main vendor ledger modal view that displays vendor financial data.

**Features:**
- Static vendor ledger modal view
- Summary cards showing key metrics
- Transaction history table
- Integration with VendorDetailDrawer for enhanced viewing
- "Full View" button to open detailed drawer
- Export functionality (PDF, Excel, CSV)
- Payment management

**Integration Points:**
- Converts `Vendor` type to `GlobalVendor` for drawer compatibility
- Calculates transactions in `VendorTransaction` format
- Computes financial summary in `VendorLedgerSummary` format

## Utility Functions

### vendorLedgerUtils.ts
Contains core business logic for vendor financial calculations.

**Key Exports:**

#### `getVendorTransactions()`
Aggregates transactions from multiple sources (purchases, payments) with running balance calculation.

```typescript
const transactions = getVendorTransactions(
    vendorId,
    flyashPurchases, flyashPayments,
    paverPurchases, paverPayments,
    contractPurchases, contractPayments
);
```

#### `filterTransactions()`
Filters transactions by business, type, and date range.

```typescript
const filtered = filterTransactions(transactions, {
    business: 'flyash',
    transactionType: 'purchase',
    dateFrom: '2024-01-01',
    dateTo: '2024-12-31'
});
```

#### `calculateVendorLedger()`
Calculates comprehensive financial summary across all businesses.

```typescript
const summary = calculateVendorLedger(
    vendorId,
    flyashPurchases, flyashPayments,
    paverPurchases, paverPayments,
    contractPurchases, contractPayments
);
```

### vendorExportUtils.ts
Provides export functionality for vendor reports.

**Key Exports:**

#### `generateVendorLedgerPDF()`
Generates a PDF report of vendor ledger with proper formatting.

```typescript
generateVendorLedgerPDF(vendor, summary, transactions, {
    from: '2024-01-01',
    to: '2024-12-31'
});
```

#### `exportVendorLedgerToExcel()`
Exports vendor statement to Excel format with calculations.

```typescript
exportVendorLedgerToExcel(vendor, summary, transactions, {
    from: '2024-01-01',
    to: '2024-12-31'
});
```

## Data Types

### VendorTransaction
Represents a single transaction (purchase or payment) in the ledger.

```typescript
interface VendorTransaction {
    id: string;              // Unique transaction ID
    date: string;            // Transaction date (ISO format)
    type: 'purchase' | 'payment';  // Transaction type
    business: 'flyash' | 'paver' | 'contract';  // Business unit
    reference: string;       // Reference number (e.g., PO-123456)
    debit: number;          // Amount owed (for purchases)
    credit: number;         // Amount paid (for payments)
    balance: number;        // Running balance
}
```

### VendorLedgerSummary
Aggregated financial summary for a vendor.

```typescript
interface VendorLedgerSummary {
    vendorId: string;
    vendorName: string;
    vendorPhone?: string;
    totalPurchase: number;   // Total amount purchased
    totalPaid: number;       // Total amount paid
    pending: number;         // Outstanding balance
    lastTransactionDate?: string;
    businessBreakdown: {     // Per-business summary
        flyash: { purchases: number; payments: number; pending: number };
        paver: { purchases: number; payments: number; pending: number };
        contract: { purchases: number; payments: number; pending: number };
    };
}
```

### GlobalVendor
Shared vendor record across all businesses.

```typescript
interface GlobalVendor {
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
```

## Feature Highlight: Advanced Filtering

The Transactions tab includes powerful filtering capabilities:

**Filter Options:**
- **Business Filter**: All, Flyash, Paver, or Contract
- **Transaction Type**: All, Purchases, or Payments
- **Date Range**: From and To dates

**Example Usage:**
```typescript
const filtered = filterTransactions(transactions, {
    business: 'paver',
    transactionType: 'payment',
    dateFrom: '2024-01-01',
    dateTo: '2024-06-30'
});
```

## Feature Highlight: Export Capabilities

### PDF Export
- Professional formatting with company header
- Summary section with key metrics
- Business breakdown table
- Transaction history
- Print-ready layout

### Excel Export
- Multiple sheets for different sections
- Formulas for automatic calculations
- Professional styling
- Date and currency formatting
- Proper column widths

### CSV Export
- Simple comma-separated format
- Basic formatting
- Suitable for data analysis tools

## Integration Examples

### Opening the Detail Drawer
```typescript
const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);

<VendorDetailDrawer
    isOpen={isDetailDrawerOpen}
    onClose={() => setIsDetailDrawerOpen(false)}
    vendor={globalVendor}
    summary={drawerSummary}
    transactions={drawerTransactions}
/>

<button onClick={() => setIsDetailDrawerOpen(true)}>
    👁️ Full View
</button>
```

### Calculating Summary
```typescript
const drawerSummary = useMemo((): VendorLedgerSummary => {
    const totalPurchase = drawerTransactions
        .filter(t => t.type === 'purchase')
        .reduce((sum, t) => sum + t.debit, 0);
    
    const totalPaid = drawerTransactions
        .filter(t => t.type === 'payment')
        .reduce((sum, t) => sum + t.credit, 0);
    
    return {
        vendorId,
        vendorName: vendor?.name || '',
        totalPurchase,
        totalPaid,
        pending: totalPurchase - totalPaid,
        // ... business breakdown
    };
}, [drawerTransactions, vendor, vendorId]);
```

## Future Enhancements

1. **Document Management**
   - Upload and store invoices
   - Bill management
   - Payment receipt tracking
   - Document preview and download

2. **Analytics & Insights**
   - Payment trend charts
   - Spending patterns by business
   - Vendor performance metrics
   - Late payment tracking

3. **Actions & Management**
   - Edit vendor details from drawer
   - Batch payment processing
   - Payment reminders
   - Vendor rating system

4. **Advanced Features**
   - Email statement generation
   - Automated reconciliation
   - Credit limit management
   - Payment term analysis

## UI/UX Features

### Responsive Design
- Desktop: Full-width drawer with sidebar
- Tablet: Optimized drawer layout
- Mobile: Full-screen modal with touch-friendly controls

### Dark Mode Support
- Automatic theme detection
- Smooth color transitions
- Proper contrast ratios for accessibility

### Accessibility
- Keyboard navigation support
- ARIA labels for screen readers
- Semantic HTML structure
- Proper focus management

### Performance Optimizations
- Memoized calculations for expensive operations
- Efficient re-rendering with useMemo hooks
- Lazy loading of transaction history
- Optimized filtering algorithms

## Error Handling

The system includes proper error handling for:
- Export failures with user feedback
- Missing vendor data gracefully handling
- Transaction filtering edge cases
- Invalid date ranges

## Build Status
✅ Successfully builds without TypeScript errors
- Vite build time: ~3.19s
- No critical warnings related to vendor system

## Testing Recommendations

1. **Unit Tests**
   - Transaction filtering logic
   - Summary calculations
   - Export functions

2. **Integration Tests**
   - VendorDetailDrawer with AppState
   - VendorLedgerView integration
   - Cross-business transaction aggregation

3. **UI Tests**
   - Drawer open/close animations
   - Tab switching
   - Export menu functionality
   - Dark/light mode switching

## Maintenance Notes

- Keep transaction types consistent across all modules
- Monitor business type enum (flyash, paver, contract)
- Update formatters if currency format changes
- Test exports with large datasets periodically
