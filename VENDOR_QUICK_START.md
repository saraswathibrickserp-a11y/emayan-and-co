# Vendor Management System - Quick Start Guide

## 🚀 Getting Started

### Accessing the Vendor Management System

1. **From Main Sidebar**
   - Navigate to "Vendors" (General tab)
   - View list of all vendors across all businesses

2. **Viewing Vendor Details**
   - Click on any vendor row
   - VendorLedgerView modal opens showing:
     - Summary cards (opening balance, purchases, paid, outstanding)
     - Transaction history table
     - Export options
     - "Full View" button

3. **Enhanced Detail View**
   - Click "Full View" button in VendorLedgerView
   - VendorDetailDrawer opens with full capabilities:
     - Overview tab (vendor info + summary)
     - Transactions tab (history with filters)
     - Documents tab (upcoming feature)
     - Export options

## 📊 Understanding the Dashboard

### Summary Cards Explained

**Opening Balance**
- Amount owed at the beginning (before ERP system)
- Carried over liability

**Total Purchases**
- Sum of all purchase orders for this vendor
- Increases the amount owed

**Total Paid**
- Sum of all payments made to vendor
- Decreases the amount owed

**Current Outstanding**
- Amount currently owed to vendor
- Calculated as: Opening Balance + Purchases - Payments

### Business Breakdown

Each vendor's data is tracked separately for:
- **Flyash**: Flyash business unit
- **Paver**: Paver/blocks business unit
- **Contract**: Contract work

View breakdown in Overview tab to see:
- How much purchased from each business
- How much paid to each business
- Outstanding amount per business

## 🔍 Filtering Transactions

### Available Filters (Transactions Tab)

**1. Business Filter**
- All Businesses
- Flyash only
- Paver only
- Contract only

**2. Transaction Type Filter**
- All Transactions
- Purchases only (debits)
- Payments only (credits)

**3. Date Range**
- From Date: Start of date range
- To Date: End of date range

### Example Scenarios

**Find all Paver payments in 2024**
```
Business Filter: Paver
Transaction Type: Payments
Date Range: 2024-01-01 to 2024-12-31
```

**Check Flyash purchases in Q1 2024**
```
Business Filter: Flyash
Transaction Type: Purchases
Date Range: 2024-01-01 to 2024-03-31
```

**View all transactions for a vendor**
```
Business Filter: All Businesses
Transaction Type: All Transactions
Date Range: Leave empty for all dates
```

## 💾 Exporting Reports

### PDF Export
- Professional formatted document
- Includes vendor header information
- Summary section with key metrics
- Business breakdown table
- Transaction history
- Print-ready format

**Best for:**
- Printing and archiving
- Sharing via email
- Management reporting
- Compliance documentation

### Excel Export
- Spreadsheet format
- Multiple sections with formulas
- Business breakdown calculations
- Transaction details
- Proper formatting and styling

**Best for:**
- Data analysis
- Importing into accounting software
- Further calculations
- Data sharing with spreadsheet tools

### How to Export

1. Open VendorDetailDrawer ("Full View" button)
2. Click "Export" button in footer
3. Select format:
   - 📄 Export as PDF
   - 📊 Export as Excel
4. File automatically downloads

**Note:** Exports include only filtered data if filters are applied

## 📝 Transaction Types Explained

### Purchase Transactions (Debit)
- Representation: Increases amount owed
- Marked with Blue badge
- Shows material name and quantity
- Reference format: PO-XXXXXX
- Impact: Adds to pending amount

### Payment Transactions (Credit)
- Representation: Decreases amount owed
- Marked with Green badge
- Shows payment method and notes
- Can be:
  - **Specific Payments**: Against specific purchase
  - **General Payments**: On account (not tied to specific purchase)
- Impact: Reduces pending amount

## 🔄 Understanding Running Balance

The balance shown in transactions is a **running balance**:

```
Opening Balance:        ₹ 50,000
+ Purchase 1:           + ₹ 10,000  = ₹ 60,000
+ Purchase 2:           + ₹ 15,000  = ₹ 75,000
- Payment 1:            - ₹ 20,000  = ₹ 55,000
- Payment 2:            - ₹ 25,000  = ₹ 30,000

Final Outstanding:      ₹ 30,000
```

Each row shows cumulative amount owed up to that point in time.

## ⚙️ Features Available

### ✅ Currently Available
- View vendor information (name, contact, email, address)
- Full transaction history with running balances
- Advanced filtering by business, type, and date
- Business-wise breakdown
- PDF and Excel exports
- Opening balance tracking
- Dark/light mode support

### 🔜 Coming Soon
- Document upload and management
- Invoice and bill tracking
- Payment receipt storage
- Vendor detail editing
- Payment analytics and charts
- Email statement generation
- Batch payment processing

## 💡 Pro Tips

### Tip 1: Quick Balance Check
- Check "Current Outstanding" in summary cards
- Shows total amount due to vendor instantly

### Tip 2: Business-Wise Analysis
- Use Business filter to analyze one unit at a time
- Helps identify which business owes most

### Tip 3: Year-End Reports
- Set date range to full year
- Filter by business
- Export to Excel for analysis
- Use for annual settlement

### Tip 4: Recent Activity
- Leave date range empty for all time
- Apply business filter
- Sort will show oldest transactions first
- Scroll to see most recent

### Tip 5: Payment Reconciliation
- Filter for "Payments" only
- Select specific business
- Use to reconcile bank statements
- Export for accounting records

## 🛠️ Common Tasks

### Task: Find unpaid invoices
1. Click vendor → "Full View"
2. Go to Transactions tab
3. Filter: Business (as needed), Type: Purchases
4. Look for oldest purchases without matching payments
5. Note the reference number and amount

### Task: Generate year-end statement
1. Click vendor → "Full View"
2. Set date range: Jan 1 - Dec 31 of year
3. Click Export → PDF
4. Save as vendor name + Year
5. Share with vendor or accountant

### Task: Check specific business spending
1. Click vendor → "Full View"
2. Filter Business: Select specific unit
3. Review purchases and payments
4. Check pending amount for that business

### Task: Verify payment received
1. Click vendor → "Full View"
2. Filter Type: Payments
3. Search for payment date
4. Verify amount matches
5. Cross-reference with bank statement

### Task: Analyze spending trends
1. Click vendor → "Full View"
2. Filter by specific business
3. Export to Excel
4. Create pivot table or chart
5. Analyze monthly/quarterly trends

## 📱 Mobile Usage

The vendor management system is fully responsive:

### Mobile Features
- Full-screen drawer view
- Touch-friendly buttons and controls
- Optimized table view
- Easy navigation between tabs
- Quick filter access

### Mobile Tips
- Swipe to scroll long transaction lists
- Tap filter buttons to open dropdowns
- Use landscape mode for table view
- Export functionality works the same

## ❓ FAQ

**Q: How is "Current Outstanding" calculated?**
A: Opening Balance + Total Purchases - Total Payments

**Q: Can I edit vendor information from this view?**
A: Not yet. Coming in a future update. For now, use the main Vendor edit option.

**Q: What if a vendor appears in multiple businesses?**
A: The system tracks the vendor globally but shows business breakdown of transactions.

**Q: Can I undo a payment if entered incorrectly?**
A: Use the delete button in transaction row (on hover). This removes the transaction.

**Q: How far back are transactions stored?**
A: All transactions since the vendor was created are available.

**Q: Can I export a filtered report?**
A: Yes! Export includes only transactions matching your current filters.

**Q: What formats are supported for export?**
A: Currently PDF and Excel. CSV coming soon.

## 🆘 Troubleshooting

### Issue: No transactions showing
**Solutions:**
- Check that vendor has purchases/payments recorded
- Try removing filters to see all data
- Verify vendor ID is correct
- Refresh page and try again

### Issue: Export not downloading
**Solutions:**
- Check browser download settings
- Try different export format
- Ensure pop-ups are not blocked
- Check browser console for errors

### Issue: Incorrect balance
**Solutions:**
- Verify opening balance is set correctly
- Check all purchases and payments are recorded
- Ensure payments are linked to correct vendor
- Manually verify calculation

### Issue: Filter not working
**Solutions:**
- Clear all filters and try one at a time
- Check date format (should be YYYY-MM-DD)
- Refresh page
- Try different filter combination

## 📞 Support

For additional help:
1. Check VENDOR_MANAGEMENT_GUIDE.md for detailed information
2. Review VENDOR_ARCHITECTURE.md for technical details
3. Contact support team with:
   - Vendor name
   - Issue description
   - Screenshots
   - Date/time of issue

---

**Version:** 1.0  
**Last Updated:** 2024  
**Status:** Production Ready
