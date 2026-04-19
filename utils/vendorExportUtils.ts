/**
 * VENDOR EXPORT UTILITIES
 * Generate PDF and Excel reports for vendor ledgers
 */

import { VendorTransaction, VendorLedgerSummary } from './vendorLedgerUtils';
import { formatCurrency, formatDate } from './formatters';

/**
 * Generate PDF content for vendor ledger
 * Uses browser's print/PDF capabilities
 */
export const generateVendorLedgerPDF = (
    vendor: { id: string; name: string; phone?: string; address?: string; email?: string; createdAt?: string },
    summary: VendorLedgerSummary,
    transactions: VendorTransaction[],
    dateRange?: { from?: string; to?: string }
) => {
    const now = new Date();
    const dateRangeText = dateRange?.from && dateRange?.to 
        ? `${formatDate(dateRange.from)} to ${formatDate(dateRange.to)}`
        : 'All Transactions';

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Vendor Ledger - ${vendor.name}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Arial', sans-serif; color: #333; line-height: 1.6; }
        .container { max-width: 900px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; border-bottom: 3px solid #1f2937; padding-bottom: 15px; margin-bottom: 20px; }
        .company-name { font-size: 24px; font-weight: bold; color: #1f2937; }
        .report-title { font-size: 18px; font-weight: 600; color: #374151; margin-top: 8px; }
        .vendor-info { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-bottom: 20px; }
        .info-block { padding: 10px; background: #f9fafb; border-left: 4px solid #2563eb; }
        .info-label { font-size: 12px; color: #6b7280; text-transform: uppercase; font-weight: 600; }
        .info-value { font-size: 14px; color: #1f2937; font-weight: 500; margin-top: 4px; }
        .summary-section { margin-bottom: 25px; }
        .summary-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; margin-bottom: 20px; }
        .summary-card { padding: 15px; border: 1px solid #e5e7eb; border-radius: 6px; }
        .summary-card.pending { border-left: 4px solid #ef4444; }
        .summary-card.paid { border-left: 4px solid #10b981; }
        .summary-label { font-size: 12px; color: #6b7280; text-transform: uppercase; }
        .summary-amount { font-size: 20px; font-weight: bold; margin-top: 6px; }
        .summary-amount.pending { color: #ef4444; }
        .summary-amount.paid { color: #10b981; }
        .breakdown-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .breakdown-table th { background: #f3f4f6; padding: 10px; text-align: left; font-weight: 600; border-bottom: 2px solid #d1d5db; }
        .breakdown-table td { padding: 10px; border-bottom: 1px solid #e5e7eb; }
        .breakdown-table tr:hover { background: #f9fafb; }
        .transactions-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .transactions-table th { background: #1f2937; color: white; padding: 12px; text-align: left; font-weight: 600; }
        .transactions-table td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
        .transactions-table tr:hover { background: #f9fafb; }
        .type-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
        .type-purchase { background: #dbeafe; color: #1e40af; }
        .type-payment { background: #dcfce7; color: #166534; }
        .business-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; background: #f3f4f6; color: #374151; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 12px; color: #6b7280; }
        .signature-line { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
        .signature-block { text-align: center; }
        .signature-name { margin-top: 40px; font-weight: 600; }
        .section-title { font-size: 14px; font-weight: 700; color: #1f2937; margin-bottom: 12px; margin-top: 20px; }
        table { page-break-inside: avoid; }
        @media print {
            body { margin: 0; padding: 0; }
            .container { padding: 10px; }
            .header { page-break-after: avoid; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="company-name">📊 FlyAsh ERP System</div>
            <div class="report-title">Vendor Ledger Report</div>
        </div>

        <div class="vendor-info">
            <div class="info-block">
                <div class="info-label">Vendor Name</div>
                <div class="info-value">${vendor.name}</div>
            </div>
            <div class="info-block">
                <div class="info-label">Phone</div>
                <div class="info-value">${vendor.phone || 'N/A'}</div>
            </div>
            <div class="info-block">
                <div class="info-label">Report Period</div>
                <div class="info-value">${dateRangeText}</div>
            </div>
        </div>

        <div class="summary-section">
            <div class="section-title">Financial Summary</div>
            <div class="summary-grid">
                <div class="summary-card">
                    <div class="summary-label">Total Purchase</div>
                    <div class="summary-amount">${formatCurrency(summary.totalPurchase)}</div>
                </div>
                <div class="summary-card paid">
                    <div class="summary-label">Total Paid</div>
                    <div class="summary-amount paid">${formatCurrency(summary.totalPaid)}</div>
                </div>
                <div class="summary-card ${summary.pending > 0 ? 'pending' : 'paid'}">
                    <div class="summary-label">Pending Amount</div>
                    <div class="summary-amount ${summary.pending > 0 ? 'pending' : 'paid'}">${formatCurrency(summary.pending)}</div>
                </div>
            </div>
        </div>

        <div class="summary-section">
            <div class="section-title">Business Breakdown</div>
            <table class="breakdown-table">
                <thead>
                    <tr>
                        <th>Business</th>
                        <th style="text-align: right;">Purchases</th>
                        <th style="text-align: right;">Payments</th>
                        <th style="text-align: right;">Pending</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>FlyAsh</td>
                        <td style="text-align: right;">${formatCurrency(summary.businessBreakdown.flyash.purchases)}</td>
                        <td style="text-align: right;">${formatCurrency(summary.businessBreakdown.flyash.payments)}</td>
                        <td style="text-align: right; color: ${summary.businessBreakdown.flyash.pending > 0 ? '#ef4444' : '#10b981'}">${formatCurrency(summary.businessBreakdown.flyash.pending)}</td>
                    </tr>
                    <tr>
                        <td>Paver</td>
                        <td style="text-align: right;">${formatCurrency(summary.businessBreakdown.paver.purchases)}</td>
                        <td style="text-align: right;">${formatCurrency(summary.businessBreakdown.paver.payments)}</td>
                        <td style="text-align: right; color: ${summary.businessBreakdown.paver.pending > 0 ? '#ef4444' : '#10b981'}">${formatCurrency(summary.businessBreakdown.paver.pending)}</td>
                    </tr>
                    <tr>
                        <td>Contract</td>
                        <td style="text-align: right;">${formatCurrency(summary.businessBreakdown.contract.purchases)}</td>
                        <td style="text-align: right;">${formatCurrency(summary.businessBreakdown.contract.payments)}</td>
                        <td style="text-align: right; color: ${summary.businessBreakdown.contract.pending > 0 ? '#ef4444' : '#10b981'}">${formatCurrency(summary.businessBreakdown.contract.pending)}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        ${transactions.length > 0 ? `
        <div class="summary-section">
            <div class="section-title">Transaction History</div>
            <table class="transactions-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Business</th>
                        <th>Reference</th>
                        <th style="text-align: right;">Debit</th>
                        <th style="text-align: right;">Credit</th>
                        <th style="text-align: right;">Balance</th>
                    </tr>
                </thead>
                <tbody>
                    ${transactions.map(t => `
                        <tr>
                            <td>${formatDate(t.date)}</td>
                            <td><span class="type-badge type-${t.type}">${t.type === 'purchase' ? 'Purchase' : 'Payment'}</span></td>
                            <td><span class="business-badge">${t.business.toUpperCase()}</span></td>
                            <td>${t.reference}</td>
                            <td style="text-align: right;">${t.debit > 0 ? formatCurrency(t.debit) : '-'}</td>
                            <td style="text-align: right;">${t.credit > 0 ? formatCurrency(t.credit) : '-'}</td>
                            <td style="text-align: right; font-weight: 600; color: ${t.balance > 0 ? '#ef4444' : '#10b981'}">${formatCurrency(t.balance)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        ` : ''}

        <div class="footer">
            <p>Generated on ${formatDate(now.toISOString())} at ${now.toLocaleTimeString()}</p>
            <div class="signature-line">
                <div class="signature-block">
                    <div style="border-top: 2px solid #1f2937; margin-bottom: 8px;"></div>
                    <div class="signature-name">Authorized Signature</div>
                </div>
                <div class="signature-block">
                    <div style="border-top: 2px solid #1f2937; margin-bottom: 8px;"></div>
                    <div class="signature-name">Date</div>
                </div>
            </div>
        </div>
    </div>

    <script>
        window.onload = function() { window.print(); };
    </script>
</body>
</html>
    `;

    // Open in new window for printing/PDF saving
    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
    }
};

/**
 * Export vendor ledger to Excel format
 */
export const exportVendorLedgerToExcel = (
    vendor: { id: string; name: string; phone?: string; address?: string; email?: string; createdAt?: string },
    summary: VendorLedgerSummary,
    transactions: VendorTransaction[],
    dateRange?: { from?: string; to?: string }
) => {
    const rows: any[] = [];

    // Header
    rows.push(['VENDOR LEDGER REPORT']);
    rows.push([]);
    rows.push(['Vendor Name', vendor.name]);
    rows.push(['Phone', vendor.phone || 'N/A']);
    rows.push(['Address', vendor.address || 'N/A']);
    rows.push(['Email', vendor.email || 'N/A']);
    rows.push([]);

    // Summary
    rows.push(['FINANCIAL SUMMARY']);
    rows.push(['Total Purchase', formatCurrency(summary.totalPurchase)]);
    rows.push(['Total Paid', formatCurrency(summary.totalPaid)]);
    rows.push(['Pending Amount', formatCurrency(summary.pending)]);
    rows.push([]);

    // Business Breakdown
    rows.push(['BUSINESS BREAKDOWN']);
    rows.push(['Business', 'Purchases', 'Payments', 'Pending']);
    rows.push(['Flyash', formatCurrency(summary.businessBreakdown.flyash.purchases), formatCurrency(summary.businessBreakdown.flyash.payments), formatCurrency(summary.businessBreakdown.flyash.pending)]);
    rows.push(['Paver', formatCurrency(summary.businessBreakdown.paver.purchases), formatCurrency(summary.businessBreakdown.paver.payments), formatCurrency(summary.businessBreakdown.paver.pending)]);
    rows.push(['Contract', formatCurrency(summary.businessBreakdown.contract.purchases), formatCurrency(summary.businessBreakdown.contract.payments), formatCurrency(summary.businessBreakdown.contract.pending)]);
    rows.push([]);

    // Transactions
    if (transactions.length > 0) {
        rows.push(['TRANSACTION HISTORY']);
        rows.push(['Date', 'Type', 'Business', 'Reference', 'Debit', 'Credit', 'Balance']);
        transactions.forEach(t => {
            rows.push([
                formatDate(t.date),
                t.type === 'purchase' ? 'Purchase' : 'Payment',
                t.business.toUpperCase(),
                t.reference,
                t.debit > 0 ? formatCurrency(t.debit) : '',
                t.credit > 0 ? formatCurrency(t.credit) : '',
                formatCurrency(t.balance),
            ]);
        });
    }

    // Add footer
    rows.push([]);
    rows.push(['Generated on', new Date().toLocaleString()]);

    // Convert to CSV and download
    const csv = rows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `vendor-ledger-${vendor.name}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
