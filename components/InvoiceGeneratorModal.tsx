import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppStateHook, Sale, InvoiceDetails, InvoiceLineItem, InvoiceSettings } from '../types';
import { generateInvoicePdf, generateInvoiceXlsx, generateInvoiceCsv } from '../utils/invoiceGenerator';
import { prepareInvoiceData, isDuplicateInvoiceNumber } from '../utils/invoiceUtils';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { toast } from '../utils/toast';
import { numberToWords } from '../utils/numberToWords';
import { Spinner } from './Spinner';
import { useClickOutside } from '../hooks/useClickOutside';

interface InvoiceGeneratorModalProps {
    isOpen: boolean;
    onClose: () => void;
    sale: Sale;
    appState: AppStateHook;
}

const BRAND_PRIMARY = '#FF7A00';

// --- Icons ---
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const ChevronDown = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>;

export const InvoiceGeneratorModal: React.FC<InvoiceGeneratorModalProps> = ({ isOpen, onClose, sale, appState }) => {
    const { saveInvoice, state } = appState;
    
    // --- UI State ---
    const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
    const [isAutoSaving, setIsAutoSaving] = useState(false);
    const [isExporting, setIsExporting] = useState<'pdf' | 'xlsx' | 'csv' | null>(null);
    const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
    const downloadMenuRef = useRef<HTMLDivElement>(null);

    useClickOutside(downloadMenuRef, () => setIsDownloadMenuOpen(false));
    
    // --- Logic State ---
    const [gstType, setGstType] = useState<'Intra-state' | 'Inter-state'>('Intra-state');
    const [gstRate, setGstRate] = useState<number>(0); // Default to 0% GST as per request
    const [settings, setSettings] = useState<InvoiceSettings>({
        accentColor: BRAND_PRIMARY,
        fontFamily: 'Inter',
        headerTitle: 'INVOICE', // Default to 'INVOICE' as per request
        notes: '',
        terms: '',
        logo: state.settings.companyProfile.logo || ''
    });
    const [invoiceData, setInvoiceData] = useState<InvoiceDetails | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDuplicate, setIsDuplicate] = useState(false);

    // --- Initialization & Logic ---
    useEffect(() => {
        if (isOpen && sale) {
            const existing = sale.invoice;
            if (existing) {
                setInvoiceData(existing);
                setGstType(existing.gstType);
                setGstRate(existing.gstRate);
                if (existing.settings) setSettings(existing.settings);
            } else {
                // Default to 0% GST if no existing invoice
                const newData = prepareInvoiceData(sale, state, { gstType: 'Intra-state', gstRate: 0 });
                newData.settings = settings; 
                setInvoiceData(newData);
            }
        }
    }, [isOpen, sale, state, settings]);

    useEffect(() => {
        if (!invoiceData) return;
        const subtotal = invoiceData.lineItems.reduce((sum, item) => sum + item.amount, 0);
        let cgst = 0, sgst = 0, igst = 0;
        if (gstType === 'Intra-state') {
            cgst = subtotal * (gstRate / 200);
            sgst = subtotal * (gstRate / 200);
        } else {
            igst = subtotal * (gstRate / 100);
        }
        const totalTax = cgst + sgst + igst;
        const invoiceTotal = subtotal + totalTax;

        // Carry payment details from the current sale state
        const totalPaid = sale.payments.reduce((sum, p) => sum + Number(p.amount), 0);
        const balanceDue = invoiceTotal - totalPaid;

        const updatedData = { 
            ...invoiceData, 
            gstType, 
            gstRate, 
            taxableValue: subtotal, 
            cgstAmount: cgst, 
            sgstAmount: sgst, 
            igstAmount: igst, 
            totalTax, 
            invoiceTotal,
            totalPaid,
            balanceDue,
            amountInWords: numberToWords(Math.round(invoiceTotal)) + " Only", 
            settings 
        };
        if (JSON.stringify(updatedData) !== JSON.stringify(invoiceData)) setInvoiceData(updatedData);
    }, [gstType, gstRate, settings, invoiceData, sale.payments]);

    useEffect(() => {
        if (invoiceData?.billNo) {
            setIsDuplicate(isDuplicateInvoiceNumber(state.sales, invoiceData.billNo, sale.id));
        }
    }, [invoiceData?.billNo, state.sales, sale.id]);

    // --- Handlers ---
    const handleLineItemChange = (index: number, field: keyof InvoiceLineItem, value: string | number) => {
        if (!invoiceData) return;
        const newItems = [...invoiceData.lineItems];
        const item = { ...newItems[index], [field]: value };
        if (field === 'quantity' || field === 'rate') item.amount = Number(item.quantity) * Number(item.rate);
        newItems[index] = item;
        setInvoiceData({ ...invoiceData, lineItems: newItems });
        triggerAutoSaveIndicator();
    };

    const triggerAutoSaveIndicator = () => {
        setIsAutoSaving(true);
        setTimeout(() => setIsAutoSaving(false), 800);
    };

    const handleSave = async () => {
        if (!invoiceData) return;
        setIsSaving(true);
        const savedId = await saveInvoice(invoiceData, sale.id);
        setIsSaving(false);
        if (savedId) {
            toast('Invoice saved.', 'success');
            onClose();
        }
    };

    const handleExport = async (format: 'pdf' | 'xlsx' | 'csv') => {
        if (!invoiceData) {
            toast('Invoice data not available.', 'error');
            return;
        }
        setIsExporting(format);
        setIsDownloadMenuOpen(false);
        await new Promise(res => setTimeout(res, 300));
        try {
            switch (format) {
                case 'pdf': generateInvoicePdf(invoiceData); break;
                case 'xlsx': generateInvoiceXlsx(invoiceData); break;
                case 'csv': generateInvoiceCsv(invoiceData); break;
            }
            toast(`Generated ${format.toUpperCase()}`, 'success');
        } catch (e) {
            toast('Export failed', 'error');
        } finally {
            setIsExporting(null);
        }
    };

    if (!isOpen || !invoiceData) return null;

    // --- Styles ---
    const inputClasses = "w-full text-sm bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-xl px-4 py-2.5 outline-none transition-all";
    const labelClass = "text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest block mb-1.5 ml-1";
    const sectionTitleClass = "text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2 after:content-[''] after:h-px after:flex-1 after:bg-gray-100 dark:after:bg-gray-800 after:ml-2";

    const InvoiceIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <line x1="10" y1="9" x2="8" y2="9"></line>
        </svg>
    );

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-6 lg:p-8">
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" 
                onClick={onClose}
            />
            
            <motion.div 
                initial={{ scale: 0.98, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="relative w-full max-w-[1280px] bg-white dark:bg-dark-background rounded-[2.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.25)] flex flex-col overflow-hidden h-full max-h-[92vh] border border-white/20"
            >
                {/* 1️⃣ HEADER */}
                <div className="flex-shrink-0 h-20 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between px-10 bg-white dark:bg-dark-background/80 backdrop-blur-md z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                            <InvoiceIcon />
                        </div>
                        <div>
                            <h2 className="font-display font-black text-lg tracking-tight leading-none text-gray-900 dark:text-white">Professional Invoice Editor</h2>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Status: Drafting Document</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-8">
                        <AnimatePresence>
                            {isAutoSaving && (
                                <motion.span 
                                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                                    className="text-[10px] uppercase font-bold text-primary tracking-widest flex items-center gap-2"
                                >
                                    <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                                    Syncing changes...
                                </motion.span>
                            )}
                        </AnimatePresence>
                        <button onClick={onClose} className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-400 hover:text-gray-900 dark:hover:text-white">
                            <CloseIcon />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
                    
                    {/* 2️⃣ LEFT PANEL: EDITOR */}
                    <div className="w-full lg:w-[480px] flex-shrink-0 border-r border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden bg-white dark:bg-dark-background">
                        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar space-y-12">
                            
                            {/* General Meta */}
                            <section>
                                <h3 className={sectionTitleClass}>Invoice Header</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Invoice #</label>
                                        <input 
                                            value={invoiceData.billNo} 
                                            onChange={e => setInvoiceData({...invoiceData, billNo: e.target.value})} 
                                            className={`${inputClasses} font-mono font-bold text-primary`} 
                                        />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Issue Date</label>
                                        <input 
                                            type="date"
                                            value={invoiceData.invoiceDate} 
                                            onChange={e => setInvoiceData({...invoiceData, invoiceDate: e.target.value})} 
                                            className={inputClasses} 
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Billing Section */}
                            <section>
                                <h3 className={sectionTitleClass}>Recipient Details</h3>
                                <div className="space-y-5">
                                    <div>
                                        <label className={labelClass}>Customer Name</label>
                                        <input 
                                            value={invoiceData.customerDetails.name} 
                                            onChange={e => setInvoiceData({...invoiceData, customerDetails: {...invoiceData.customerDetails, name: e.target.value}})} 
                                            className={inputClasses} 
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelClass}>GSTIN</label>
                                            <input 
                                                value={invoiceData.customerDetails.gstin || ''} 
                                                onChange={e => setInvoiceData({...invoiceData, customerDetails: {...invoiceData.customerDetails, gstin: e.target.value.toUpperCase()}})} 
                                                className={inputClasses} 
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Phone</label>
                                            <input 
                                                value={invoiceData.customerDetails.phone || ''} 
                                                onChange={e => setInvoiceData({...invoiceData, customerDetails: {...invoiceData.customerDetails, phone: e.target.value}})} 
                                                className={inputClasses} 
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClass}>Billing Address</label>
                                        <textarea 
                                            rows={2}
                                            value={invoiceData.customerDetails.address || ''} 
                                            onChange={e => setInvoiceData({...invoiceData, customerDetails: {...invoiceData.customerDetails, address: e.target.value}})} 
                                            className={`${inputClasses} resize-none min-h-[80px]`}
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Tax Section */}
                            <section>
                                <h3 className={sectionTitleClass}>Fiscal Config</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>GST Percentage</label>
                                        <div className="relative">
                                            <input 
                                                type="number" 
                                                value={gstRate} 
                                                onChange={e => setGstRate(parseFloat(e.target.value) || 0)} 
                                                className={`${inputClasses} pr-8 font-mono`}
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">%</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClass}>Transaction Type</label>
                                        <select 
                                            value={gstType} 
                                            onChange={e => setGstType(e.target.value as any)}
                                            className={inputClasses}
                                        >
                                            <option value="Intra-state">Local (CGST+SGST)</option>
                                            <option value="Inter-state">IGST (Inter-state)</option>
                                        </select>
                                    </div>
                                </div>
                            </section>

                            {/* Branding Section */}
                            <section>
                                <button 
                                    onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                                    className="w-full flex items-center justify-between p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 text-[11px] font-black text-gray-500 uppercase tracking-widest hover:text-primary transition-all group"
                                >
                                    <span>Branding & Terms</span>
                                    <div className={`transition-transform duration-300 ${isAdvancedOpen ? 'rotate-180' : ''}`}>
                                        <ChevronDown />
                                    </div>
                                </button>
                                <AnimatePresence>
                                    {isAdvancedOpen && (
                                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="pt-6 space-y-5 overflow-hidden">
                                            <div>
                                                <label className={labelClass}>Document Header</label>
                                                <input value={settings.headerTitle} onChange={e => setSettings({...settings, headerTitle: e.target.value})} className={inputClasses} />
                                            </div>
                                            <div>
                                                <label className={labelClass}>Terms & Conditions</label>
                                                <textarea rows={3} value={settings.terms} onChange={e => setSettings({...settings, terms: e.target.value})} className={`${inputClasses} text-xs`} />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </section>
                        </div>

                        {/* ACTION FOOTER */}
                        <div className="p-8 bg-gray-50/50 dark:bg-dark-content-area/20 border-t border-gray-100 dark:border-gray-800">
                            <div className="flex gap-4 relative">
                                <div className="flex-1 flex shadow-lg" ref={downloadMenuRef}>
                                    <button 
                                        onClick={() => handleExport('pdf')}
                                        disabled={!!isExporting}
                                        className="flex-1 bg-gray-900 dark:bg-white dark:text-gray-900 text-white font-black text-[11px] uppercase tracking-widest rounded-l-2xl hover:bg-black dark:hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2 h-12"
                                    >
                                        {isExporting === 'pdf' ? <Spinner className="w-3.5 h-3.5 text-white dark:text-gray-900" /> : <DownloadIcon />}
                                        {isExporting === 'pdf' ? 'Drafting...' : 'Export Document'}
                                    </button>
                                    <button 
                                        onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)}
                                        className="px-4 bg-gray-800 dark:bg-gray-100 text-white dark:text-gray-900 rounded-r-2xl border-l border-white/10 dark:border-gray-300 hover:opacity-90 transition-all flex items-center justify-center"
                                    >
                                        <ChevronDown />
                                    </button>
                                    
                                    <AnimatePresence>
                                        {isDownloadMenuOpen && (
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                className="absolute bottom-full left-0 w-full mb-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.2)] p-2 z-20 overflow-hidden"
                                            >
                                                <button onClick={() => handleExport('xlsx')} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 dark:hover:bg-gray-700 rounded-2xl flex items-center justify-between group transition-colors">
                                                    <span className="group-hover:translate-x-1 transition-transform">Excel Spreadsheet (.xlsx)</span>
                                                    {isExporting === 'xlsx' && <Spinner className="w-3 h-3 text-primary" />}
                                                </button>
                                                <button onClick={() => handleExport('csv')} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 dark:hover:bg-gray-700 rounded-2xl flex items-center justify-between group transition-colors">
                                                    <span className="group-hover:translate-x-1 transition-transform">CSV Data Format (.csv)</span>
                                                    {isExporting === 'csv' && <Spinner className="w-3 h-3 text-primary" />}
                                                </button>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                                
                                <button 
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="px-8 bg-primary text-white font-black text-[11px] uppercase tracking-widest rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary-hover active:scale-[0.98] transition-all flex items-center gap-2 h-12"
                                >
                                    {isSaving ? 'Processing...' : 'Finalize'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 3️⃣ RIGHT PANEL: ITEM EDITOR & PREVIEW */}
                    <div className="flex-1 bg-slate-100 dark:bg-slate-900 p-8 md:p-12 overflow-y-auto custom-scrollbar flex flex-col items-center">
                        <div className="bg-white text-slate-900 w-full max-w-[840px] min-h-[1180px] p-16 shadow-2xl rounded-sm transition-all border border-slate-200 flex flex-col" style={{ fontFamily: settings.fontFamily }}>
                            
                            {/* Header Section */}
                            <div className="flex justify-between items-start mb-16">
                                <div className="space-y-4">
                                    <h1 className="text-3xl font-black uppercase tracking-tight text-slate-950 leading-none">{invoiceData.companyDetails.name}</h1>
                                    <p className="text-[12px] text-slate-600 font-semibold whitespace-pre-line leading-relaxed uppercase tracking-wider max-w-[340px]">{invoiceData.companyDetails.address}</p>
                                    <p className="text-[11px] font-black mt-6 px-4 py-1.5 bg-slate-100 rounded-md inline-block border border-slate-200">GSTIN: {invoiceData.companyDetails.gst}</p>
                                </div>
                                <div className="text-right">
                                    <h2 className="text-5xl font-black mb-10 text-slate-200 uppercase tracking-tighter leading-none select-none">{settings.headerTitle}</h2>
                                    <div className="space-y-6">
                                        <div>
                                            <p className="text-[10px] uppercase font-black text-slate-500 tracking-[0.2em] mb-1">Building Ref</p>
                                            <p className="text-xl font-mono font-black leading-none text-primary">{invoiceData.billNo}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] uppercase font-black text-slate-500 tracking-[0.2em] mb-1">Issue Timestamp</p>
                                            <p className="text-sm font-black leading-none text-slate-900">{formatDate(invoiceData.invoiceDate)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Consignee Section */}
                            <div className="mb-16">
                                <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-6 flex items-center gap-2 after:h-px after:flex-1 after:bg-slate-100 after:ml-2">Consignee Details</h3>
                                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                    <p className="text-2xl font-black tracking-tight text-slate-950">{invoiceData.customerDetails.name}</p>
                                    <p className="text-slate-600 mt-3 leading-relaxed text-sm font-semibold uppercase tracking-wide max-w-sm">{invoiceData.customerDetails.address || 'Address not specified'}</p>
                                    {invoiceData.customerDetails.gstin && (
                                        <p className="text-xs font-black text-slate-950 mt-4">GSTIN: {invoiceData.customerDetails.gstin}</p>
                                    )}
                                </div>
                            </div>

                            {/* Item Entry Grid (Fully Editable) */}
                            <div className="flex-1">
                                <table className="w-full mb-16 border-collapse">
                                    <thead className="border-b-2 border-slate-950 bg-slate-50">
                                        <tr className="text-left text-[11px] font-black uppercase tracking-[0.2em] text-slate-950">
                                            <th className="py-5 pr-4 pl-4">Supply Description</th>
                                            <th className="py-5 px-4 text-right">Qty</th>
                                            <th className="py-5 px-4 text-right">Base Rate</th>
                                            <th className="py-5 pl-4 pr-4 text-right">Net Value</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {invoiceData.lineItems.map((item, idx) => (
                                            <tr key={idx} className="group border-b border-slate-200 hover:bg-slate-50/50 transition-colors">
                                                <td className="py-5 pr-4 pl-4">
                                                    <input 
                                                        value={item.description}
                                                        onChange={e => handleLineItemChange(idx, 'description', e.target.value)}
                                                        className="w-full bg-transparent font-bold text-slate-950 border-none focus:ring-0 px-0"
                                                    />
                                                </td>
                                                <td className="py-5 px-4 text-right">
                                                    <input 
                                                        type="number"
                                                        value={item.quantity}
                                                        onChange={e => handleLineItemChange(idx, 'quantity', parseFloat(e.target.value) || 0)}
                                                        className="w-20 bg-transparent font-mono font-bold text-slate-700 text-right border-none focus:ring-0 px-0"
                                                    />
                                                </td>
                                                <td className="py-5 px-4 text-right">
                                                    <input 
                                                        type="number"
                                                        step="0.01"
                                                        value={item.rate}
                                                        onChange={e => handleLineItemChange(idx, 'rate', parseFloat(e.target.value) || 0)}
                                                        className="w-24 bg-transparent font-mono font-bold text-slate-700 text-right border-none focus:ring-0 px-0"
                                                    />
                                                </td>
                                                <td className="py-5 pl-4 pr-4 text-right">
                                                    <span className="font-mono font-black text-slate-950">{formatCurrency(item.amount)}</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Summary Footer */}
                            <div className="flex justify-between items-start pt-8 border-t border-slate-100">
                                <div className="flex-1 pr-16">
                                    <div className="mb-10">
                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Amount (In Words)</p>
                                        <p className="text-[13px] font-black text-slate-800 leading-relaxed italic border-l-4 border-slate-100 pl-4">{invoiceData.amountInWords}</p>
                                    </div>
                                    {settings.terms && (
                                        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Notices & Terms</p>
                                            <p className="text-[11px] text-slate-600 font-semibold whitespace-pre-line leading-loose uppercase tracking-wide">{settings.terms}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="w-[340px]">
                                    <div className="space-y-4 text-sm">
                                        <div className="flex justify-between text-slate-600 font-bold">
                                            <span className="uppercase tracking-widest text-[10px] font-black">Base Value</span>
                                            <span className="font-mono">{formatCurrency(invoiceData.taxableValue)}</span>
                                        </div>
                                        {invoiceData.cgstAmount > 0 && (
                                            <div className="flex justify-between text-slate-600 font-bold">
                                                <span className="uppercase tracking-widest text-[10px] font-black">CGST ({gstRate/2}%)</span>
                                                <span className="font-mono">+{formatCurrency(invoiceData.cgstAmount)}</span>
                                            </div>
                                        )}
                                        {invoiceData.sgstAmount > 0 && (
                                            <div className="flex justify-between text-slate-600 font-bold">
                                                <span className="uppercase tracking-widest text-[10px] font-black">SGST ({gstRate/2}%)</span>
                                                <span className="font-mono">+{formatCurrency(invoiceData.sgstAmount)}</span>
                                            </div>
                                        )}
                                        {invoiceData.igstAmount > 0 && (
                                            <div className="flex justify-between text-slate-600 font-bold">
                                                <span className="uppercase tracking-widest text-[10px] font-black">IGST ({gstRate}%)</span>
                                                <span className="font-mono">+{formatCurrency(invoiceData.igstAmount)}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between pt-4 border-t border-slate-200 text-slate-800 font-bold">
                                            <span className="uppercase tracking-widest text-[10px] font-black">Invoice Total</span>
                                            <span className="font-mono">{formatCurrency(invoiceData.invoiceTotal)}</span>
                                        </div>
                                        
                                        {/* Partial Payment Section in Preview */}
                                        {invoiceData.totalPaid !== undefined && invoiceData.totalPaid > 0 && (
                                            <>
                                                <div className="flex justify-between text-positive font-bold">
                                                    <span className="uppercase tracking-widest text-[10px] font-black">Amount Already Paid</span>
                                                    <span className="font-mono">-{formatCurrency(invoiceData.totalPaid)}</span>
                                                </div>
                                                <div className="flex justify-between border-t-4 border-slate-950 pt-8 mt-4">
                                                    <span className="text-[12px] font-black uppercase tracking-[0.3em] text-slate-950">Net Balance Due</span>
                                                    <span className="text-4xl font-black font-mono text-slate-950 tracking-tighter leading-none">{formatCurrency(invoiceData.balanceDue || 0)}</span>
                                                </div>
                                            </>
                                        )}

                                        {(!invoiceData.totalPaid || invoiceData.totalPaid <= 0) && (
                                            <div className="flex justify-between border-t-4 border-slate-950 pt-8 mt-4">
                                                <span className="text-[12px] font-black uppercase tracking-[0.3em] text-slate-950">Grand Total</span>
                                                <span className="text-4xl font-black font-mono text-slate-950 tracking-tighter leading-none">{formatCurrency(invoiceData.invoiceTotal)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};