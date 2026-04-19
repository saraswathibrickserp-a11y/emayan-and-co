
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Sale, InvoiceDetails, InvoiceLineItem, AppStateHook } from '../types';
import { toast } from '../utils/toast';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { generateInvoicePdf, generateInvoiceXlsx, generateInvoiceCsv, generateInvoiceDocx } from '../utils/invoiceGenerator';
import { prepareInvoiceData } from '../utils/invoiceUtils';
import { numberToWords } from '../utils/numberToWords';

interface InvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    sale: Sale;
    appState: AppStateHook;
}

const INVOICE_TEMPLATE_KEY = 'brickErpInvoiceTemplate_v1';

const defaultTemplate = {
    accentColor: '#1E88E5',
    fontFamily: 'Roboto',
};

// Helper component for editable fields
const EditableField: React.FC<{ value: string | number; onUpdate: (newValue: string) => void; className?: string; as?: React.ElementType; isNumeric?: boolean }> = ({ value, onUpdate, className = '', as: Component = 'p', isNumeric = false }) => {
    const elRef = useRef<HTMLElement>(null);

    const handleBlur = () => {
        const textValue = elRef.current?.textContent || '';
        if (isNumeric) {
            const numericValue = textValue.replace(/[^0-9.]/g, '');
            onUpdate(numericValue);
        } else {
            onUpdate(textValue);
        }
    };
    
    // Set content only once to avoid re-rendering issues with contentEditable
    useEffect(() => {
        if (elRef.current) {
            elRef.current.textContent = String(value);
        }
    }, []); // Run only on mount

    return React.createElement(Component, {
        ref: elRef,
        contentEditable: true,
        suppressContentEditableWarning: true,
        onBlur: handleBlur,
        className: `editable-field ${className}`,
    });
};

const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '30, 136, 229';
};

const recalculateTotals = (invoiceState: InvoiceDetails): InvoiceDetails => {
    const newState = { ...invoiceState };

    // Assuming single line item for bricks as per logic in prepareInvoiceData
    const lineItem = newState.lineItems[0];
    const quantity = Number(lineItem.quantity) || 0;
    const rate = Number(lineItem.rate) || 0;
    
    const subtotal = quantity * rate;
    lineItem.amount = subtotal;
    newState.taxableValue = subtotal;

    let cgst = 0, sgst = 0, igst = 0;
    if (newState.gstRate > 0) {
        if (newState.gstType === 'Inter-state') {
            igst = subtotal * (newState.gstRate / 100);
        } else {
            cgst = subtotal * (newState.gstRate / 200);
            sgst = subtotal * (newState.gstRate / 200);
        }
    }
    
    newState.cgstAmount = cgst;
    newState.sgstAmount = sgst;
    newState.igstAmount = igst;
    newState.totalTax = cgst + sgst + igst;
    newState.invoiceTotal = subtotal + newState.totalTax;
    newState.amountInWords = numberToWords(Math.round(newState.invoiceTotal)) + " Only";

    return newState;
};


export const InvoiceModal: React.FC<InvoiceModalProps> = ({ isOpen, onClose, sale, appState }) => {
    const [template, setTemplate] = useState(defaultTemplate);
    const [gstRate, setGstRate] = useState<number>(0);
    const [isIgst, setIsIgst] = useState(false);
    const [isExporting, setIsExporting] = useState<string | null>(null);

    const [editableInvoice, setEditableInvoice] = useState<InvoiceDetails | null>(null);

    // Initialize/reset editable state when a new sale is passed in
    useEffect(() => {
        if (sale && appState.state) {
            const initialData = prepareInvoiceData(sale, appState.state, { 
                gstType: isIgst ? 'Inter-state' : 'Intra-state', 
                gstRate: gstRate || 0 
            });
            setEditableInvoice(initialData);
        }
    }, [sale, appState.state]);

    // Recalculate totals when GST settings change
    useEffect(() => {
        setEditableInvoice(currentData => {
            if (!currentData) return null;
            const updatedData = { ...currentData, gstRate: gstRate || 0, gstType: isIgst ? 'Inter-state' : 'Intra-state' as 'Intra-state' | 'Inter-state' };
            return recalculateTotals(updatedData);
        });
    }, [gstRate, isIgst]);

    useEffect(() => {
        try {
            const storedTemplate = localStorage.getItem(INVOICE_TEMPLATE_KEY);
            if (storedTemplate) setTemplate(JSON.parse(storedTemplate));
        } catch (error) { console.error('Failed to load invoice template', error); }
    }, []);

    const saveTemplate = () => {
        try {
            localStorage.setItem(INVOICE_TEMPLATE_KEY, JSON.stringify(template));
            toast('Template saved as default!', 'success');
        } catch (error) { toast('Failed to save template.', 'error'); }
    };

    const resetTemplate = () => {
        localStorage.removeItem(INVOICE_TEMPLATE_KEY);
        setTemplate(defaultTemplate);
        toast('Template reset to default.', 'info');
    };

    const handleUpdate = (updater: (draft: InvoiceDetails) => void, shouldRecalculate = false) => {
        setEditableInvoice(currentData => {
            if (!currentData) return null;
            const draft = JSON.parse(JSON.stringify(currentData)); // Deep copy
            updater(draft);
            return shouldRecalculate ? recalculateTotals(draft) : draft;
        });
    };
    
    const handleExport = async (format: 'pdf' | 'xlsx' | 'csv' | 'docx') => {
        if (!editableInvoice) {
            toast('Invoice data not available.', 'error');
            return;
        }
        setIsExporting(format);
        await new Promise(res => setTimeout(res, 300));
        try {
            if (format === 'pdf') generateInvoicePdf(editableInvoice);
            if (format === 'xlsx') generateInvoiceXlsx(editableInvoice);
            if (format === 'csv') generateInvoiceCsv(editableInvoice);
            if (format === 'docx') generateInvoiceDocx(editableInvoice);
            toast(`Invoice exported as ${format.toUpperCase()}`, 'success');
        } catch (e) {
            toast('Export failed. See console for details.', 'error');
            console.error(e);
        }
        setIsExporting(null);
    };

    const fontStyle = { fontFamily: template.fontFamily, '--accent-color': template.accentColor, '--accent-color-rgb': hexToRgb(template.accentColor) } as React.CSSProperties;
    const inputClasses = "block w-full text-sm bg-white dark:bg-dark-content-area/50 border border-border dark:border-dark-border rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/50";
    
    if (!editableInvoice) return null; // Render nothing until state is ready

    const lineItem = editableInvoice.lineItems[0];

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Invoice for ${sale.particulars}`} size="6xl" footer={<button onClick={onClose} className="bg-primary text-white font-semibold py-2 px-4 rounded-lg">Close</button>}>
            <style>{`
                .editable-field { transition: all 0.2s; padding: 2px; border: 1px solid transparent; border-radius: 4px; }
                .editable-field:hover { border-color: rgba(var(--accent-color-rgb), 0.3); background-color: rgba(var(--accent-color-rgb), 0.05); }
                .editable-field:focus { outline: none; border-color: var(--accent-color); background-color: rgba(var(--accent-color-rgb), 0.1); box-shadow: 0 0 5px rgba(var(--accent-color-rgb), 0.5); }
            `}</style>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[65vh]" style={fontStyle}>
                {/* Preview */}
                <div className="lg:col-span-2 bg-gray-100 dark:bg-black/20 p-4 rounded-lg overflow-hidden">
                    <div className="w-full h-full bg-white dark:bg-dark-card shadow-lg rounded-sm overflow-y-auto p-8 text-sm transform scale-[0.9] origin-top">
                        <div className="relative">
                             {editableInvoice.watermark && ( <div className="absolute inset-0 flex items-center justify-center"><p className={`text-8xl font-black -rotate-45 ${editableInvoice.watermark === 'PAID' ? 'text-green-500/10' : 'text-red-500/10'}`}>{editableInvoice.watermark}</p></div> )}
                            <header className="flex justify-between items-start pb-6 border-b-2" style={{ borderColor: template.accentColor }}>
                                <div>
                                    <EditableField as="h1" value={editableInvoice.companyDetails.name} onUpdate={v => handleUpdate(d => { d.companyDetails.name = v })} className="text-2xl font-bold" />
                                    <EditableField value={editableInvoice.companyDetails.address.replace(/\n/g, ', ')} onUpdate={v => handleUpdate(d => { d.companyDetails.address = v })} className="text-gray-600 dark:text-gray-400" />
                                    <EditableField value={`GSTIN: ${editableInvoice.companyDetails.gst}`} onUpdate={v => handleUpdate(d => { d.companyDetails.gst = v.replace('GSTIN: ','') })} />
                                </div>
                                <div className="text-right">
                                    <h2 className="text-3xl font-bold">INVOICE</h2>
                                    <EditableField value={`No: ${editableInvoice.billNo}`} onUpdate={v => handleUpdate(d => { d.billNo = v.replace('No: ','') })} as="p" />
                                    <p><b>Date:</b> {formatDate(sale.date)}</p>
                                </div>
                            </header>
                            <section className="grid grid-cols-2 gap-4 my-6">
                                <div>
                                    <h3 className="font-bold mb-1" style={{ color: template.accentColor }}>BILL TO:</h3>
                                    <EditableField as="p" value={editableInvoice.customerDetails.name} onUpdate={v => handleUpdate(d => { d.customerDetails.name = v })} className="font-semibold" />
                                    <EditableField as="p" value={`GSTIN: ${editableInvoice.customerDetails.gstin || ''}`} onUpdate={v => handleUpdate(d => { d.customerDetails.gstin = v.replace('GSTIN: ','') })} />
                                </div>
                            </section>
                            <table className="w-full text-left">
                                <thead className="text-white" style={{ backgroundColor: template.accentColor }}>
                                    <tr><th className="p-2">Item</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Rate</th><th className="p-2 text-right">Amount</th></tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    <tr>
                                        <td className="p-2"><EditableField value={lineItem.description} onUpdate={v => handleUpdate(d => { d.lineItems[0].description = v })} /></td>
                                        <td className="p-2 text-right"><EditableField isNumeric value={formatNumber(lineItem.quantity, 0)} onUpdate={v => handleUpdate(d => { d.lineItems[0].quantity = Number(v) || 0 }, true)} /></td>
                                        <td className="p-2 text-right"><EditableField isNumeric value={formatCurrency(lineItem.rate)} onUpdate={v => handleUpdate(d => { d.lineItems[0].rate = Number(v) || 0 }, true)} /></td>
                                        <td className="p-2 text-right">{formatCurrency(lineItem.amount)}</td>
                                    </tr>
                                </tbody>
                            </table>
                            <footer className="flex justify-end mt-6">
                                <div className="w-full max-w-sm">
                                    <div className="flex justify-between py-1"><span className="font-semibold">Subtotal:</span><span>{formatCurrency(editableInvoice.taxableValue)}</span></div>
                                    {editableInvoice.cgstAmount > 0 && <div className="flex justify-between py-1"><span className="font-semibold">CGST:</span><span>{formatCurrency(editableInvoice.cgstAmount)}</span></div>}
                                    {editableInvoice.sgstAmount > 0 && <div className="flex justify-between py-1"><span className="font-semibold">SGST:</span><span>{formatCurrency(editableInvoice.sgstAmount)}</span></div>}
                                    {editableInvoice.igstAmount > 0 && <div className="flex justify-between py-1"><span className="font-semibold">IGST:</span><span>{formatCurrency(editableInvoice.igstAmount)}</span></div>}
                                    <div className="flex justify-between py-2 mt-2 font-bold text-lg border-t-2" style={{ borderColor: template.accentColor }}>
                                        <span>Grand Total:</span><span style={{ color: template.accentColor }}>{formatCurrency(editableInvoice.invoiceTotal)}</span>
                                    </div>
                                    <div className="mt-2 text-xs"><b>In Words:</b> {editableInvoice.amountInWords}</div>
                                </div>
                            </footer>
                        </div>
                    </div>
                </div>
                {/* Settings */}
                <div className="p-4 bg-gray-50 dark:bg-dark-content-area rounded-lg space-y-6">
                    <div>
                        <h3 className="font-bold mb-2">GST Settings</h3>
                        <div className="space-y-3">
                            <div>
                                <label className="text-sm font-medium">GST Rate (%)</label>
                                <select value={gstRate} onChange={e => setGstRate(Number(e.target.value))} className={inputClasses}>
                                    <option value="0">No GST</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option>
                                </select>
                            </div>
                             <div className="flex items-center gap-2 pt-2">
                                <input type="checkbox" id="isIgst" checked={isIgst} onChange={e => setIsIgst(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"/>
                                <label htmlFor="isIgst" className="text-sm">Apply as IGST (Inter-state)</label>
                            </div>
                        </div>
                    </div>
                     <div>
                        <h3 className="font-bold mb-2">Template Settings</h3>
                         <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium">Accent Color</label>
                                <input type="color" value={template.accentColor} onChange={e => setTemplate(t => ({...t, accentColor: e.target.value}))} className="w-24 h-8" />
                            </div>
                            <div>
                                <label className="text-sm font-medium">Font Family</label>
                                <select value={template.fontFamily} onChange={e => setTemplate(t => ({...t, fontFamily: e.target.value}))} className={inputClasses}>
                                    <option value="Roboto">Roboto</option><option value="Inter">Inter</option><option value="Poppins">Poppins</option><option value="serif">Serif</option>
                                </select>
                            </div>
                             <div className="flex gap-2 pt-2">
                                <button onClick={saveTemplate} className="w-full text-sm bg-primary text-white font-semibold py-2 px-3 rounded-lg hover:bg-primary-hover transition-colors">Save as Default</button>
                                <button onClick={resetTemplate} className="w-full text-sm bg-gray-200 dark:bg-dark-border text-text-secondary font-semibold py-2 px-3 rounded-lg hover:bg-gray-300 transition-colors">Reset</button>
                            </div>
                        </div>
                    </div>
                     <div>
                        <h3 className="font-bold mb-2">Export</h3>
                        <div className="grid grid-cols-2 gap-2">
                            {['pdf', 'xlsx', 'csv', 'docx'].map(format => (
                                <button key={format} onClick={() => handleExport(format as any)} disabled={!!isExporting} className="bg-white dark:bg-dark-border p-3 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-dark-border/80 transition-colors disabled:opacity-50">
                                    {isExporting === format ? <Spinner className="h-4 w-4 mx-auto text-primary" /> : `Download .${format}`}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};
