
import { Sale, InvoiceDetails, AppState, InvoiceLineItem, Payment } from '../types';
import { numberToWords } from './numberToWords';
import { getTodayDateString } from './formatters';

export const generateInvoiceNumber = (sales: Sale[]): string => {
    const currentYear = new Date().getFullYear();
    // Filter sales that have an invoice generated
    const invoices = sales.filter(s => s.invoice && s.invoice.billNo.startsWith(`INV-${currentYear}`));
    
    const existingNumbers = invoices
        .map(s => parseInt(s.invoice!.billNo.split('-')[2], 10))
        .filter(n => !isNaN(n));

    const nextNumber = (Math.max(0, ...existingNumbers) + 1);
    return `INV-${currentYear}-${String(nextNumber).padStart(4, '0')}`;
};

export const calculateInvoiceTotals = (
    baseAmount: number,
    gstRate: number,
    gstType: 'Intra-state' | 'Inter-state'
) => {
    const taxableValue = baseAmount;
    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (gstType === 'Intra-state') {
        cgstAmount = taxableValue * (gstRate / 200);
        sgstAmount = taxableValue * (gstRate / 200);
    } else {
        igstAmount = taxableValue * (gstRate / 100);
    }

    const totalTax = cgstAmount + sgstAmount + igstAmount;
    const invoiceTotal = taxableValue + totalTax;

    return {
        taxableValue: taxableValue,
        cgstAmount: cgstAmount,
        sgstAmount: sgstAmount,
        igstAmount: igstAmount,
        totalTax: totalTax,
        invoiceTotal: invoiceTotal
    };
};

export const prepareInvoiceData = (
    sale: Sale,
    appState: AppState,
    gstDetails: { gstType: 'Intra-state' | 'Inter-state'; gstRate: number }
): InvoiceDetails => {
    const { companyProfile } = appState.settings;
    
    const lineItems: InvoiceLineItem[] = [
        {
            description: 'Fly Ash Bricks',
            hsnCode: '6810', // Common HSN for Fly Ash Bricks
            quantity: sale.bricksSold || 0,
            rate: sale.pricePerBrick || 0,
            amount: sale.amount
        }
    ];

    // FIX: Default gstRate to 0 if not provided in gstDetails
    const currentGstRate = gstDetails.gstRate !== undefined ? gstDetails.gstRate : 0;
    const calculations = calculateInvoiceTotals(sale.amount, currentGstRate, gstDetails.gstType);
    
    // Calculate payment details
    const totalPaid = sale.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const balanceDue = calculations.invoiceTotal - totalPaid;

    return {
        billNo: sale.invoice?.billNo || generateInvoiceNumber(appState.sales),
        invoiceDate: sale.invoice?.invoiceDate || getTodayDateString(),
        gstType: gstDetails.gstType,
        gstRate: currentGstRate, // Use the (possibly defaulted) currentGstRate
        taxableValue: calculations.taxableValue,
        cgstAmount: calculations.cgstAmount,
        sgstAmount: calculations.sgstAmount,
        igstAmount: calculations.igstAmount,
        totalTax: calculations.totalTax,
        invoiceTotal: calculations.invoiceTotal,
        totalPaid: totalPaid,
        balanceDue: balanceDue,
        amountInWords: numberToWords(Math.round(calculations.invoiceTotal)) + " Only",
        customerDetails: {
            name: sale.particulars,
            phone: sale.invoice?.customerDetails.phone || '',
            address: sale.invoice?.customerDetails.address || '',
            gstin: sale.invoice?.customerDetails.gstin || ''
        },
        companyDetails: companyProfile,
        lineItems: lineItems,
        payments: sale.payments as Payment[] // Include full payment history
    };
};

export const isDuplicateInvoiceNumber = (sales: Sale[], billNo: string, currentSaleId: string): boolean => {
    return sales.some(s => s.id !== currentSaleId && s.invoice?.billNo === billNo);
};
