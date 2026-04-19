
import { InvoiceDetails, Payment } from '../types';
import { formatDate, formatCurrency, formatNumber } from './formatters';
import { exportToCsv } from './exporters';

// Add declarations for CDN-loaded libraries
declare var jspdf: any;
declare var XLSX: any;

// Professional Palette
const COLORS = {
    BLACK: [15, 23, 42] as [number, number, number],      // slate-900
    GRAY_TEXT: [100, 116, 139] as [number, number, number], // slate-500
    GRAY_LIGHT: [248, 250, 252] as [number, number, number], // slate-50
    GRAY_BORDER: [226, 232, 240] as [number, number, number], // slate-200
    WHITE: [255, 255, 255] as [number, number, number]
};

/**
 * GENERATES A PROFESSIONALLY TYPESET GST INVOICE PDF
 * Adheres to a strict grid system with precise text alignment.
 */
export const generateInvoicePdf = (data: InvoiceDetails) => {
    const doc = new jspdf.jsPDF('p', 'mm', 'a4');
    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;
    const margin = 15;
    const rightEdge = pageWidth - margin;
    const font = 'helvetica';

    // --- 1. CORPORATE HEADER (LEFT: Company | RIGHT: Invoice Meta) ---
    let y = 20;
    
    // Logo Placement
    if (data.companyDetails.logo) {
        try {
            doc.addImage(data.companyDetails.logo, 'PNG', margin, y - 5, 22, 22, undefined, 'FAST');
        } catch (e) {
            console.warn("Logo rendering failed", e);
        }
    }

    // Company Info Block (Left Aligned to Margin)
    const companyStartX = data.companyDetails.logo ? margin + 28 : margin;
    doc.setFont(font, 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLORS.BLACK);
    doc.text(data.companyDetails.name.toUpperCase(), companyStartX, y);
    
    doc.setFont(font, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.GRAY_TEXT);
    const companyAddress = doc.splitTextToSize(data.companyDetails.address.replace(/\n/g, ', '), 80);
    doc.text(companyAddress, companyStartX, y + 6);
    
    y += 6 + (companyAddress.length * 4);
    doc.setFont(font, 'bold');
    doc.text(`GSTIN: ${data.companyDetails.gst}`, companyStartX, y);
    doc.setFont(font, 'normal');
    doc.text(` | Contact: ${data.companyDetails.mobile}`, companyStartX + 40, y);

    // Document Title (Right Aligned Top)
    doc.setFontSize(22);
    doc.setFont(font, 'bold');
    doc.setTextColor(...COLORS.GRAY_TEXT);
    doc.text(data.settings?.headerTitle || 'INVOICE', rightEdge, 22, { align: 'right' });

    // Invoice Meta Block (Right Aligned Grid)
    // Labels left-aligned at X, Values right-aligned at rightEdge
    const metaLabelX = pageWidth - 60;
    const drawMetaRow = (label: string, value: string, posY: number) => {
        doc.setFontSize(8);
        doc.setFont(font, 'bold');
        doc.setTextColor(...COLORS.GRAY_TEXT);
        doc.text(label, metaLabelX, posY);
        
        doc.setFont(font, 'bold');
        doc.setTextColor(...COLORS.BLACK);
        doc.text(value, rightEdge, posY, { align: 'right' });
    };

    let metaY = 32;
    drawMetaRow("Invoice No:", data.billNo, metaY);
    drawMetaRow("Invoice Date:", formatDate(data.invoiceDate), metaY + 6);
    drawMetaRow("Supply Place:", data.companyDetails.state || 'Tamilnadu', metaY + 12);

    // --- 2. RECIPIENT DETAILS (BILLED TO) ---
    y = Math.max(y + 15, metaY + 25);
    
    // Background Band
    doc.setFillColor(...COLORS.GRAY_LIGHT);
    doc.rect(margin, y, pageWidth - (margin * 2), 28, 'F');
    
    doc.setFontSize(7.5);
    doc.setFont(font, 'bold');
    doc.setTextColor(...COLORS.GRAY_TEXT);
    doc.text("BILLED TO", margin + 5, y + 8);
    
    doc.setFontSize(11);
    doc.setTextColor(...COLORS.BLACK);
    doc.text(data.customerDetails.name.toUpperCase(), margin + 5, y + 14);
    
    doc.setFontSize(8.5);
    doc.setFont(font, 'normal');
    doc.setTextColor(...COLORS.GRAY_TEXT);
    const custAddr = doc.splitTextToSize(data.customerDetails.address || 'Address not specified', 100);
    doc.text(custAddr, margin + 5, y + 19);

    if (data.customerDetails.gstin) {
        doc.setFontSize(7.5);
        doc.setFont(font, 'bold');
        doc.text("CUSTOMER GSTIN", rightEdge - 50, y + 8);
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.BLACK);
        doc.text(data.customerDetails.gstin, rightEdge - 5, y + 14, { align: 'right' });
    }

    // --- 3. ITEM TABLE (STRICT ALIGNMENT) ---
    y += 38;
    const tableBody = data.lineItems.map((item, i) => [
        String(i + 1).padStart(2, '0'),
        item.description,
        item.hsnCode || '6810',
        formatNumber(item.quantity, 0),
        formatNumber(item.rate, 2),
        '0.00', // Discount
        `${data.gstRate}%`,
        formatNumber(item.amount, 2)
    ]);

    (doc as any).autoTable({
        startY: y,
        head: [['S.No', 'Description', 'HSN/SAC', 'Quantity', 'Rate', 'Discount', 'Tax %', 'Amount']],
        body: tableBody,
        theme: 'plain',
        headStyles: { 
            fillColor: COLORS.GRAY_LIGHT, 
            textColor: COLORS.GRAY_TEXT, 
            fontSize: 7.5, 
            fontStyle: 'bold',
            halign: 'center'
        },
        styles: { 
            fontSize: 9, 
            cellPadding: 4,
            textColor: COLORS.BLACK,
            lineWidth: 0,
            font: font
        },
        columnStyles: {
            0: { cellWidth: 12, halign: 'center' }, // S.No
            1: { cellWidth: 'auto', halign: 'left' }, // Description
            2: { cellWidth: 20, halign: 'center' }, // HSN
            3: { cellWidth: 18, halign: 'right' }, // Qty
            4: { cellWidth: 22, halign: 'right' }, // Rate
            5: { cellWidth: 18, halign: 'right' }, // Disc
            6: { cellWidth: 15, halign: 'right' }, // Tax
            7: { cellWidth: 28, halign: 'right', fontStyle: 'bold' }, // Amount
        },
        didDrawCell: (hookData: any) => {
            if (hookData.section === 'body') {
                doc.setDrawColor(...COLORS.GRAY_BORDER);
                doc.setLineWidth(0.1);
                doc.line(hookData.cell.x, hookData.cell.y + hookData.cell.height, hookData.cell.x + hookData.cell.width, hookData.cell.y + hookData.cell.height);
            }
        },
        // Table headers also need to follow alignment logic
        didParseCell: (hookData: any) => {
            if (hookData.section === 'head' && hookData.column.index === 1) {
                hookData.cell.styles.halign = 'left';
            }
            if (hookData.section === 'head' && hookData.column.index >= 3) {
                hookData.cell.styles.halign = 'right';
            }
        }
    });

    // --- 4. TOTALS SECTION ---
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    const summaryWidth = 65;
    const summaryLabelX = pageWidth - margin - summaryWidth;

    const drawTotalLine = (label: string, value: string, isGrand = false, isBold = false, isAlignedLeft = false) => {
        doc.setFontSize(isGrand ? 11 : 8.5);
        doc.setFont(font, (isGrand || isBold) ? 'bold' : 'normal');
        doc.setTextColor(...((isGrand || isBold) ? COLORS.BLACK : COLORS.GRAY_TEXT));
        doc.text(label, isAlignedLeft ? margin : summaryLabelX, finalY);
        
        doc.setFont(font, 'bold');
        doc.setTextColor(...COLORS.BLACK);
        doc.text(value, rightEdge, finalY, { align: 'right' });
        finalY += isGrand ? 10 : 6;
    };

    drawTotalLine("Subtotal", formatCurrency(data.taxableValue));
    if (data.cgstAmount > 0) drawTotalLine(`CGST (${data.gstRate/2}%)`, formatCurrency(data.cgstAmount));
    if (data.sgstAmount > 0) drawTotalLine(`SGST (${data.gstRate/2}%)`, formatCurrency(data.sgstAmount));
    if (data.igstAmount > 0) drawTotalLine(`IGST (${data.gstRate}%)`, formatCurrency(data.igstAmount));
    drawTotalLine("Round-off", "0.00");
    
    doc.setDrawColor(...COLORS.BLACK);
    doc.setLineWidth(0.5);
    doc.line(summaryLabelX, finalY - 4, rightEdge, finalY - 4);
    drawTotalLine("INVOICE TOTAL", formatCurrency(data.invoiceTotal), true);

    // Payments Section
    // FIX: Add check for data.payments to exist before attempting to access its length
    if (data.payments && data.payments.length > 0) {
        finalY += 5; // Extra space
        doc.setFontSize(8.5);
        doc.setFont(font, 'bold');
        doc.setTextColor(...COLORS.GRAY_TEXT);
        doc.text("Payments Received:", margin, finalY);
        finalY += 5; // Small buffer

        // FIX: Explicitly define the type for `payment` in the sort and forEach callbacks
        (data.payments as Payment[]).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).forEach((payment: Payment) => {
            doc.setFont(font, 'normal');
            doc.setTextColor(...COLORS.BLACK);
            // Example: "2025-01-01: Rs 10,000.00"
            drawTotalLine(`${formatDate(payment.date)}:`, formatCurrency(payment.amount), false, false, true);
        });
        finalY += 5; // Space before total paid
        drawTotalLine("Total Paid", formatCurrency(data.totalPaid || 0), false, true);
    }
    
    if (data.balanceDue !== undefined && data.balanceDue > 0) {
        // If there are payments and still a balance, or no payments and just a balance
        drawTotalLine("BALANCE DUE", formatCurrency(data.balanceDue), true);
    }

    // --- 5. AMOUNT IN WORDS ---
    finalY += 2;
    doc.setFontSize(8.5);
    doc.setFont(font, 'bold');
    doc.setTextColor(...COLORS.GRAY_TEXT);
    doc.text("Amount in Words:", margin, finalY);
    doc.setFont(font, 'italic');
    doc.setTextColor(...COLORS.BLACK);
    doc.text(`Rupees ${data.amountInWords}`, margin + 30, finalY);

    // --- 6. FOOTER (Bank Details & Terms) ---
    // Removed Bank Details section as per user request.
    // Starting Terms and Conditions further down

    y = Math.max(finalY + 25, pageHeight - 75); // Adjust Y position based on previous content or bottom margin
    
    // Terms & Conditions (Left Aligned)
    const termsX = margin; // Align left
    doc.setFontSize(9);
    doc.setFont(font, 'bold');
    doc.setTextColor(...COLORS.BLACK);
    doc.text("TERMS & CONDITIONS", termsX, y - 5);
    doc.setFont(font, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.GRAY_TEXT);
    // Use empty string default as per request
    const terms = doc.splitTextToSize(data.settings?.terms || "", 120); 
    doc.text(terms, termsX, y);

    // Authorized Signatory (Right Aligned)
    doc.setFont(font, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.BLACK);
    doc.text(`For ${data.companyDetails.name.toUpperCase()}`, rightEdge, y - 5, { align: 'right' });
    
    doc.setDrawColor(...COLORS.GRAY_BORDER);
    doc.setLineWidth(0.2);
    doc.line(rightEdge - 50, y + 18, rightEdge, y + 18);
    doc.setFontSize(8);
    doc.text("Authorized Signatory", rightEdge, y + 23, { align: 'right' });

    // System Footer
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.GRAY_TEXT);
    doc.text("This is a computer-generated document and does not require a physical signature.", pageWidth / 2, pageHeight - 8, { align: 'center' });

    doc.save(`INVOICE_${data.billNo}.pdf`);
};

export const generateInvoiceXlsx = (data: InvoiceDetails) => {
     const wsData: (string | number | null)[][] = [
        [data.companyDetails.name.toUpperCase()],
        [data.companyDetails.address],
        [],
        ['INVOICE NO:', data.billNo, null, 'DATE:', formatDate(data.invoiceDate)],
        ['CUSTOMER:', data.customerDetails.name],
        ['GSTIN:', data.customerDetails.gstin || 'N/A'],
        [],
        ['Item Description', 'HSN/SAC', 'Quantity', 'Rate', 'Amount'],
        ...data.lineItems.map(item => [item.description, item.hsnCode, item.quantity, item.rate, item.amount]),
        [],
        [null, null, null, 'Subtotal', data.taxableValue],
        [null, null, null, 'Total Tax', data.totalTax],
        [null, null, null, 'GRAND TOTAL', data.invoiceTotal],
        [null, null, null, 'Total Paid', data.totalPaid || 0],
        [null, null, null, 'Balance Due', data.balanceDue || 0],
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoice");
    XLSX.writeFile(wb, `INVOICE_${data.billNo}.xlsx`);
};

export const generateInvoiceCsv = (data: InvoiceDetails) => {
    const headers = ['Bill No', 'Date', 'Customer', 'Item', 'Qty', 'Rate', 'Tax %', 'Total', 'Paid', 'Balance'];
    const rows = data.lineItems.map(item => [
        data.billNo,
        formatDate(data.invoiceDate),
        data.customerDetails.name,
        item.description,
        item.quantity,
        item.rate,
        `${data.gstRate}%`,
        data.invoiceTotal,
        data.totalPaid || 0,
        data.balanceDue || 0
    ]);
    exportToCsv(`INVOICE_${data.billNo}.csv`, headers, rows);
};

export const generateInvoiceDocx = (data: InvoiceDetails) => {
    // Placeholder for DOCX generation logic
    console.log("DOCX Export initialized for invoice", data.billNo);
};