# Vendor Management System - Architecture & Integration

## Component Hierarchy

```
Vendors.tsx (Main Page)
├── VendorModal (Add/Edit vendor)
├── VendorLedgerView (Vendor detail modal)
│   ├── Transaction history table
│   ├── Export buttons
│   ├── Summary cards
│   └── Full View Button
│       └── VendorDetailDrawer (Enhanced detail view)
│           ├── Overview Tab
│           │   ├── Basic Information
│           │   └── Financial Summary
│           ├── Transactions Tab
│           │   ├── Advanced Filters
│           │   └── Transaction Table
│           ├── Documents Tab (Future)
│           └── Export Options
│               ├── PDF
│               └── Excel
├── ImportModal (Bulk import)
└── ExportModal (Bulk export)
```

## Data Flow

### Vendor Ledger Calculation Flow

```
VendorLedgerView Component
    ↓
useGlobalVendors() hook
    ↓
state.vendors (Global vendor data)
    ↓
Merge with:
├── state.purchases (debit transactions)
├── state.vendorPayments (credit transactions)
└── purchase.payments[] (specific credit transactions)
    ↓
Convert to VendorTransaction format
    ↓
Calculate running balance
    ↓
VendorDetailDrawer
    ├── Display transactions
    ├── Apply filters
    └── Export reports
```

### Types and Conversions

```typescript
// Input Types
Vendor (from types.ts)
├── id: string
├── name: string
├── phone?: string
├── email?: string
├── address?: string
├── openingBalance?: number
└── ...

// Convert to GlobalVendor
GlobalVendor (from types-general.ts)
├── id: string
├── name: string
├── phone?: string
├── email?: string
├── address?: string
├── openingBalance?: number
├── createdAt?: string
└── updatedAt?: string

// Transactions
Purchase + VendorPayment + PurchasePayment
    ↓
VendorTransaction
├── id: string
├── date: string
├── type: 'purchase' | 'payment'
├── business: BusinessType
├── reference: string
├── debit: number (purchases)
├── credit: number (payments)
└── balance: number (running)

// Summary
VendorLedgerSummary
├── vendorId: string
├── vendorName: string
├── totalPurchase: number
├── totalPaid: number
├── pending: number
├── businessBreakdown: {
│   flyash: { purchases, payments, pending }
│   paver: { purchases, payments, pending }
│   contract: { purchases, payments, pending }
└── }
```

## Feature Integration Points

### 1. Vendor List → Vendor Details Flow
```
1. User clicks vendor row in Vendors page
2. VendorLedgerView modal opens
3. Shows basic transaction history
4. User clicks "Full View" button
5. VendorDetailDrawer opens in right sidebar
6. Enhanced UI with tabs and exports
```

### 2. Transaction Filtering Flow
```
1. User switches to Transactions tab in drawer
2. Selects filters (business, type, date range)
3. filterTransactions() utility applies filters
4. Filtered results display in table
5. Running balance updates accordingly
```

### 3. Export Flow
```
1. User clicks Export button in drawer
2. Select export format (PDF/Excel)
3. Trigger generateVendorLedgerPDF() or exportVendorLedgerToExcel()
4. Generate file with filtered data
5. Download to user's device
```

## Business Logic

### Running Balance Calculation
```typescript
let balance = vendor.openingBalance || 0;  // Starting balance

transactions.forEach(t => {
    if (t.type === 'purchase') {
        balance += t.debit;  // Amount owed increases
    } else {
        balance -= t.credit;  // Amount owed decreases
    }
    t.balance = balance;
});
```

### Multi-Business Aggregation
```typescript
const businessBreakdown = {
    flyash: {
        purchases: sum of flyash purchases,
        payments: sum of flyash payments,
        pending: purchases - payments
    },
    paver: {
        purchases: sum of paver purchases,
        payments: sum of paver payments,
        pending: purchases - payments
    },
    contract: {
        purchases: sum of contract purchases,
        payments: sum of contract payments,
        pending: purchases - payments
    }
};
```

## Current Implementation Status

### ✅ Completed Features
- [x] VendorDetailDrawer component with full UI
- [x] Overview tab with vendor info and metrics
- [x] Transactions tab with filtering
- [x] Advanced filtering by business, type, date range
- [x] Export to PDF and Excel
- [x] Dark mode support
- [x] Responsive design
- [x] Integration with VendorLedgerView
- [x] Running balance calculation
- [x] Business breakdown calculations

### 🔄 In Progress / Future
- [ ] Documents tab implementation
- [ ] Document upload and storage
- [ ] Invoice generation
- [ ] Payment receipt tracking
- [ ] Vendor detail editing from drawer
- [ ] Analytics and charts
- [ ] Payment trend visualization
- [ ] Email export functionality
- [ ] Batch payment processing

## Performance Considerations

### Optimization Strategies
1. **Memoization**: All calculations use `useMemo` to prevent unnecessary recalculations
2. **Lazy Filtering**: Filters are applied client-side for responsiveness
3. **Efficient Sorting**: Sort operations only on filtered data
4. **Debounced Search**: Search input should be debounced (future enhancement)

### Potential Improvements
```typescript
// Current: Recalculates on every render
const transactions = useMemo(() => {
    // Complex calculation
}, [dependencies]);

// Future: Could implement pagination
const pageSize = 50;
const currentPage = 0;
const paginatedTransactions = transactions.slice(
    currentPage * pageSize, 
    (currentPage + 1) * pageSize
);
```

## Testing Strategy

### Unit Tests
```typescript
// Test vendorLedgerUtils
describe('VendorLedgerUtils', () => {
    it('should calculate balance correctly', () => {});
    it('should filter transactions by business', () => {});
    it('should aggregate multi-business data', () => {});
    it('should handle empty transactions', () => {});
});
```

### Integration Tests
```typescript
// Test VendorDetailDrawer
describe('VendorDetailDrawer', () => {
    it('should display vendor information', () => {});
    it('should render overview tab', () => {});
    it('should filter transactions', () => {});
    it('should export to PDF', () => {});
    it('should export to Excel', () => {});
});
```

### E2E Tests
```typescript
// Test full flow
describe('Vendor Management Flow', () => {
    it('should open vendor from list and view details', () => {});
    it('should open detail drawer from ledger view', () => {});
    it('should filter and export transactions', () => {});
    it('should switch between tabs without losing data', () => {});
});
```

## Deployment Checklist

- [x] Build successfully (vite build)
- [x] No TypeScript errors
- [x] Components properly typed
- [x] Dark mode support
- [x] Responsive design
- [x] Error handling
- [ ] Performance testing with large datasets
- [ ] User acceptance testing
- [ ] Documentation complete
- [ ] Browser compatibility testing

## Known Issues & Limitations

1. **Business Type**: Currently hardcoded to 'flyash' in VendorLedgerView conversion
   - Future: Should detect business from context

2. **Documents Tab**: Placeholder only
   - Future implementation needed

3. **Export Formatting**: Basic formatting
   - Future: Could add more styling and formatting options

4. **Pagination**: No pagination for large transaction lists
   - Future: Add pagination for performance

## Next Steps for Development

1. **Week 1**: User testing and feedback collection
2. **Week 2**: 
   - Implement Documents tab
   - Add vendor detail editing
3. **Week 3**:
   - Add analytics and charts
   - Implement payment trend visualization
4. **Week 4**:
   - Optimize performance
   - Add batch operations
   - Complete admin features

## Support & Maintenance

### Common Issues
- **Export not working**: Check browser permissions
- **Transactions not showing**: Verify vendor has purchases/payments
- **Filters not applying**: Clear cache and reload

### Contact
- For bugs: Create GitHub issue
- For features: Submit feature request
- For questions: Check documentation first

## References

- [Component File](./components/VendorDetailDrawer.tsx)
- [VendorLedgerView](./components/VendorLedgerView.tsx)
- [Utility Functions](./utils/vendorLedgerUtils.ts)
- [Export Utilities](./utils/vendorExportUtils.ts)
- [Main Vendors Page](./pages/Vendors.tsx)
