import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AppStateHook, Sale, AssignedWorker, LabourType, Worker, WorkerGroup, Vehicle } from '../types';
import { toast } from '../utils/toast';
import { getTodayDateString, formatNumber, formatCurrency, formatDate } from '../utils/formatters';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { InfoCard } from './InfoCard';
import { Checkbox } from './Checkbox';
import { useDebounce } from '../hooks/useDebounce';
import { motion, AnimatePresence } from 'framer-motion';
import { ManageVehiclesModal } from './ManageVehiclesModal';
import { useTheme } from '../hooks/useTheme';
import { generateNextBillNumber, isDuplicateBillNumber } from '../utils/billing';
import { processTransactions } from '../utils/calculations';
import { LABOUR_TYPE_OPTIONS } from '../constants';

interface SalesModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    saleToEdit?: Sale | null;
    finishedGoodsStock: number;
    defaultParticulars?: string;
    initialDate?: string;
}

const Stat: React.FC<{ label: string, value: string | number, className?: string, valueClassName?: string }> = ({ label, value, className, valueClassName }) => (
    <div className={`text-sm ${className} flex justify-between items-center py-1.5 border-b border-border/30 dark:border-dark-border/30 last:border-0`}>
        <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted dark:text-dark-text-secondary">{label}</span>
        <span className={`font-bold font-mono text-text-primary dark:text-dark-text-primary ${valueClassName}`}>{value}</span>
    </div>
);

const UserCheckIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-4"/><path d="m19 8-3 3"/></svg>;
const UserXIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="11" x2="22" y2="6"/><line x1="17" y1="6" x2="22" y2="11"/></svg>;
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const XIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" {...props}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const TruckIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L17 7h-3v10"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>;
const InfoIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const EditPencilIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const UserIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const RefreshIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>;

export const SalesModal: React.FC<SalesModalProps> = ({ isOpen, onClose, appState, saleToEdit, finishedGoodsStock, defaultParticulars, initialDate }) => {
    const { state, addSale, updateSale } = appState;
    const isEditMode = !!saleToEdit;
    const [theme] = useTheme();

    const [date, setDate] = useState('');
    const [particulars, setParticulars] = useState('');
    const [bricksSold, setBricksSold] = useState('');
    const [pricePerBrick, setPricePerBrick] = useState('');
    const [amount, setAmount] = useState('');
    const [previousBalance, setPreviousBalance] = useState('0');
    const [isBalanceEditable, setIsBalanceEditable] = useState(false);
    const [billNo, setBillNo] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isDuplicate, setIsDuplicate] = useState(false);

    const [labourType, setLabourType] = useState<LabourType>('Nil');
    const [assignedWorkers, setAssignedWorkers] = useState<AssignedWorker[]>([]);
    const [pieceRate, setPieceRate] = useState<string>('0');
    const [workerSearchTerm, setWorkerSearchTerm] = useState('');
    const debouncedWorkerSearchTerm = useDebounce(workerSearchTerm, 200);
    
    const [vehicleId, setVehicleId] = useState<string>('');
    const [driverId, setDriverId] = useState<string>('');
    const [isManageVehiclesOpen, setIsManageVehiclesOpen] = useState(false);

    const existingCustomers = useMemo(() => {
        const names = state.sales.map(s => s.particulars.trim());
        return Array.from(new Set(names)).sort();
    }, [state.sales]);

    const availableDrivers = useMemo(() => {
        return state.workers.filter(w => {
            const group = state.workerGroups.find(g => g.id === w.groupId);
            const isDriverDesignation = w.designation?.toLowerCase().includes('driver');
            const isDriverGroup = group?.groupName.toLowerCase().includes('driver');
            return isDriverDesignation || isDriverGroup;
        });
    }, [state.workers, state.workerGroups]);

    useEffect(() => {
        if (!isEditMode && labourType !== 'Nil' && labourType !== 'Crane') {
            const lastSaleWithSameLabour = state.sales.find(s => s.labourType === labourType);
            if (lastSaleWithSameLabour && lastSaleWithSameLabour.pieceRate !== undefined) {
                setPieceRate(String(lastSaleWithSameLabour.pieceRate));
            }
        }
    }, [labourType, state.sales, isEditMode]);

    const calculateCustomerBalance = useCallback((custName: string) => {
        const normalizedInput = custName.trim().toLowerCase();
        const isExisting = existingCustomers.some(name => name.toLowerCase() === normalizedInput);
        
        if (isExisting) {
            const customerSales = state.sales.filter(s => s.particulars.trim().toLowerCase() === normalizedInput);
            const sortedByDate = [...customerSales].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            const initialOpeningBalance = sortedByDate[0]?.previousBalance || 0;
            const totalBilledInSystem = customerSales.reduce((sum, s) => sum + s.amount, 0);
            const totalPaidInSystem = customerSales.flatMap(s => s.payments).reduce((sum, p) => sum + p.amount, 0);
            return (initialOpeningBalance + totalBilledInSystem - totalPaidInSystem).toFixed(2);
        }
        return '0.00';
    }, [existingCustomers, state.sales]);

    useEffect(() => {
        if (!isEditMode && particulars.trim() && !isBalanceEditable) {
            setPreviousBalance(calculateCustomerBalance(particulars));
        }
    }, [particulars, calculateCustomerBalance, isEditMode, isBalanceEditable]);

    const workerDetailsMap = useMemo(() => {
        const map = new Map<string, { worker: Worker, group: WorkerGroup }>();
        state.workers.forEach(worker => {
            const group = state.workerGroups.find(g => g.id === worker.groupId);
            if (group) map.set(worker.id, { worker, group });
        });
        return map;
    }, [state.workers, state.workerGroups]);

    const filteredAvailableWorkers = useMemo(() => {
        return state.workers.filter(w => 
            w.name.toLowerCase().includes(debouncedWorkerSearchTerm.toLowerCase()) || 
            (workerDetailsMap.get(w.id)?.group.groupName.toLowerCase().includes(debouncedWorkerSearchTerm.toLowerCase()))
        ).sort((a,b) => a.name.localeCompare(b.name));
    }, [state.workers, debouncedWorkerSearchTerm, workerDetailsMap]);

    const sortedWorkerGroups = useMemo(() => {
        return [...state.workerGroups].sort((a, b) => a.groupName.localeCompare(b.groupName));
    }, [state.workerGroups]);

    useEffect(() => {
        if (saleToEdit) {
            setDate(saleToEdit.date);
            setParticulars(saleToEdit.particulars);
            setBricksSold(saleToEdit.bricksSold ? String(saleToEdit.bricksSold) : '');
            setPricePerBrick(saleToEdit.pricePerBrick ? String(saleToEdit.pricePerBrick) : '');
            setAmount(String(saleToEdit.amount));
            setPreviousBalance(String(saleToEdit.previousBalance || 0));
            setBillNo(saleToEdit.billNo);
            setLabourType(saleToEdit.labourType || 'Nil');
            setAssignedWorkers(saleToEdit.assignedWorkers || []);
            setPieceRate(String(saleToEdit.pieceRate || '0'));
            setVehicleId(saleToEdit.vehicleId || '');
            setDriverId(saleToEdit.driverId || '');
            setIsBalanceEditable(false);
        } else {
            setDate(initialDate || getTodayDateString());
            setParticulars(defaultParticulars || '');
            setBricksSold('');
            setPricePerBrick('');
            setAmount('');
            setPreviousBalance('0');
            setIsBalanceEditable(false);
            setBillNo(generateNextBillNumber(state.sales));
            setLabourType('Nil');
            setAssignedWorkers([]);
            setPieceRate('0');
            setVehicleId('');
            setDriverId('');
        }
    }, [saleToEdit, isOpen, defaultParticulars, initialDate, state.sales]);

    useEffect(() => {
        const bricks = parseFloat(bricksSold);
        const price = parseFloat(pricePerBrick);
        if (!isNaN(bricks) && bricks > 0 && !isNaN(price) && price > 0) {
            setAmount((bricks * price).toFixed(2));
        } else {
            setAmount('');
        }
    }, [bricksSold, pricePerBrick]);

    const { avgCOGSPerBrick } = useMemo(() => {
        const { finalFinishedGoods } = processTransactions(state);
        return { avgCOGSPerBrick: finalFinishedGoods.avgCostPerBrick };
    }, [state]);
    
    const saleSummary = useMemo(() => {
        const numBricks = parseFloat(bricksSold) || 0;
        const totalAmount = parseFloat(amount) || 0;
        if (numBricks === 0 || totalAmount === 0 || avgCOGSPerBrick === 0) {
            return null;
        }
        const estimatedCOGS = numBricks * avgCOGSPerBrick;
        const estimatedProfit = totalAmount - estimatedCOGS;
        const profitMarkup = estimatedCOGS > 0 ? (estimatedProfit / estimatedCOGS) * 100 : 0;
        return { estimatedCOGS, estimatedProfit, profitMarkup };
    }, [bricksSold, amount, avgCOGSPerBrick]);

    const handleBillChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newBill = e.target.value;
        setBillNo(newBill);
        setIsDuplicate(isDuplicateBillNumber(state.sales, newBill, saleToEdit?.id));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log('[SalesModal] Form submitted');
        
        const amt = parseFloat(amount) || 0;
        const bricks = bricksSold ? (parseInt(bricksSold) || 0) : undefined;
        const finalDate = date || getTodayDateString();
        const finalPieceRate = parseFloat(pieceRate) || 0;
        const finalPrevBalance = parseFloat(previousBalance) || 0;
        const rawParticulars = particulars.trim();
        
        if (!rawParticulars) {
            console.warn('[SalesModal] Particulars not provided');
            toast('Particulars/Customer Name is required.', 'error');
            return;
        }
        if (!vehicleId) {
            console.warn('[SalesModal] No vehicle selected');
            toast('Transport vehicle selection is mandatory.', 'warning');
            return;
        }
        if (labourType === 'Nil') {
            console.warn('[SalesModal] Labour type is Nil');
            toast('Labor assignment type is mandatory.', 'warning');
            return;
        }
        if (labourType !== 'Crane' && assignedWorkers.length === 0) {
            console.warn('[SalesModal] No workers assigned');
            toast('Please assign at least one worker for labor.', 'warning');
            return;
        }
        
        const normalizedInput = rawParticulars.toLowerCase().replace(/\s+/g, '');
        const matchingExisting = existingCustomers.find(name => 
            name.toLowerCase().replace(/\s+/g, '') === normalizedInput
        );
        const finalParticulars = matchingExisting || 
            rawParticulars
                .replace(/\s+/g, ' ')
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                .join(' ');
        
        setIsSaving(true);
        console.log('[SalesModal] Sale data:', {
            date: finalDate,
            particulars: finalParticulars,
            billNo,
            bricksSold: bricks,
            pricePerBrick,
            amount: amt,
            vehicleId,
            labourType,
            assignedWorkers
        });
        
        try {
            const salePayload: any = {
                date: finalDate, 
                particulars: finalParticulars, 
                billNo, 
                bricksSold: bricks, 
                pricePerBrick: pricePerBrick ? parseFloat(pricePerBrick) : undefined, 
                amount: amt,
                previousBalance: finalPrevBalance,
                vehicleId: vehicleId,
                driverId: driverId || null,
                labourType: labourType,
                pieceRate: labourType === 'Crane' ? 0 : finalPieceRate,
                assignedWorkers: labourType === 'Crane' ? [] : assignedWorkers
            };
            
            console.log('[SalesModal] Calling ', isEditMode ? 'updateSale' : 'addSale');
            
            if (isEditMode) {
                await updateSale({ ...saleToEdit!, id: saleToEdit?.id || '', ...salePayload });
                console.log('[SalesModal] Sale updated successfully');
                toast('Sale updated successfully!', 'success');
            } else {
                await addSale(salePayload);
                console.log('[SalesModal] Sale added successfully');
                toast('Sale added successfully!', 'success');
            }
            
            setIsSaving(false);
            onClose();
        } catch (error) {
            console.error('[SalesModal] Error saving sale:', error);
            toast('Failed to save sale', 'error');
            setIsSaving(false);
        }
    };

    const handleGroupSelect = useCallback((groupId: string) => {
        if (!groupId) {
            setAssignedWorkers([]);
            return;
        }
        const groupWorkers = state.workers.filter(w => w.groupId === groupId);
        const newAssigned: AssignedWorker[] = groupWorkers.map(w => {
            const group = state.workerGroups.find(g => g.id === w.groupId);
            return {
                worker_id: w.id,
                worker_name: w.name,
                group_id: w.groupId,
                group_name: group?.groupName || 'Unknown Group'
            };
        });
        const uniqueNewAssigned = Array.from(new Map(newAssigned.map(item => [item.worker_id, item])).values());
        setAssignedWorkers(prev => {
            const currentWorkerIds = new Set(prev.map(w => w.worker_id));
            const toAdd = uniqueNewAssigned.filter(aw => !currentWorkerIds.has(aw.worker_id));
            return [...prev, ...toAdd];
        });
    }, [state.workers, state.workerGroups]);

    const toggleWorkerAssignment = useCallback((worker: Worker) => {
        setAssignedWorkers(prev => {
            const isAssigned = prev.some(aw => aw.worker_id === worker.id);
            if (isAssigned) {
                return prev.filter(aw => aw.worker_id !== worker.id);
            } else {
                const group = state.workerGroups.find(g => g.id === worker.groupId);
                return [...prev, {
                    worker_id: worker.id,
                    worker_name: worker.name,
                    group_id: worker.groupId,
                    group_name: group?.groupName || 'Unknown Group'
                }];
            }
        });
    }, [state.workerGroups]);

    const removeAssignedWorker = useCallback((workerId: string) => {
        setAssignedWorkers(prev => prev.filter(aw => aw.worker_id !== workerId));
    }, []);

    const clearAllAssignedWorkers = useCallback(() => {
        setAssignedWorkers([]);
    }, []);

    const toggleBalanceEdit = () => {
        if (isBalanceEditable) {
            setPreviousBalance(calculateCustomerBalance(particulars));
        }
        setIsBalanceEditable(!isBalanceEditable);
    };

    const inputClasses = "block w-full px-4 py-3 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 transition-all text-sm font-bold";
    const duplicateInputClasses = "border-warning bg-warning/5 text-warning dark:text-yellow-300 ring-1 ring-warning";
    const primaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold uppercase tracking-widest py-3 px-8 rounded-xl hover:bg-primary-hover shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-xs";
    const secondaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-white dark:bg-dark-card border border-border dark:border-dark-border text-text-primary dark:text-dark-text-primary font-bold uppercase tracking-widest px-8 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-dark-card/80 transition-all text-xs";
    
    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title={isEditMode ? 'Edit Sale' : 'Add New Sale'}
                size="6xl"
                footer={
                    <>
                        <button type="button" onClick={onClose} className={secondaryButtonClasses}>Cancel</button>
                        <button type="submit" form="sale-form" className={primaryButtonClasses} disabled={isSaving}>
                            {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Save Sale'}
                        </button>
                    </>
                }
            >
                <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                    <form id="sale-form" onSubmit={handleSubmit} className="md:col-span-3 space-y-5">
                        <section className="space-y-4">
                            <h3 className="text-[10px] font-bold text-text-muted dark:text-gray-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 after:content-[''] after:h-px after:flex-1 after:bg-border dark:after:bg-gray-800 after:ml-2">Primary Details</h3>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Bill No</label>
                                    <input
                                        type="text"
                                        value={billNo}
                                        onChange={handleBillChange}
                                        className={`${inputClasses} ${isDuplicate ? duplicateInputClasses : ''}`}
                                    />
                                    {isDuplicate && <p className="text-[10px] text-warning font-bold mt-1 ml-1 uppercase tracking-tighter">⚠️ This Bill No already exists.</p>}
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Date</label>
                                    <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-1">
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Particulars / Customer</label>
                                    <input 
                                        list="customer-names"
                                        type="text" 
                                        value={particulars} 
                                        onChange={(e) => setParticulars(e.target.value)} 
                                        placeholder="e.g., Royal Constructions" 
                                        className={inputClasses} 
                                    />
                                    <datalist id="customer-names">
                                        {existingCustomers.map(name => <option key={name} value={name} />)}
                                    </datalist>
                                </div>
                                <div className="sm:col-span-1">
                                    <div className="flex items-center justify-between mb-1.5 ml-1">
                                        <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest flex items-center gap-1.5">
                                            Previous Due (₹)
                                            <div className="group relative">
                                                <InfoIcon className="text-text-muted cursor-help" />
                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 hidden group-hover:block bg-text-primary text-white text-[10px] p-2 rounded-lg z-20 shadow-xl">
                                                    Balance dues from before this sale. Auto-calculated for existing customers.
                                                </div>
                                            </div>
                                        </label>
                                        <div className="flex gap-2">
                                            <button 
                                                type="button" 
                                                onClick={toggleBalanceEdit}
                                                className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded transition-all flex items-center gap-1 border ${isBalanceEditable 
                                                    ? 'bg-negative text-white border-negative' 
                                                    : 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/20'}`}
                                            >
                                                {isBalanceEditable ? <XIcon className="w-2.5 h-2.5" /> : <EditPencilIcon className="w-2.5 h-2.5" />}
                                                {isBalanceEditable ? 'Cancel Manual' : 'Override'}
                                            </button>
                                            {isBalanceEditable && (
                                                <button 
                                                    type="button" 
                                                    onClick={() => setPreviousBalance(calculateCustomerBalance(particulars))}
                                                    className="text-[9px] uppercase font-bold px-2 py-0.5 rounded bg-gray-100 text-text-secondary border border-border hover:bg-gray-200 flex items-center gap-1 transition-colors"
                                                    title="Sync with system calculation"
                                                >
                                                    <RefreshIcon className="w-2.5 h-2.5" /> Recalc
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <input 
                                            type="number" 
                                            step="0.01"
                                            value={previousBalance} 
                                            onChange={(e) => setPreviousBalance(e.target.value)}
                                            className={`${inputClasses} font-mono ${!isBalanceEditable ? 'bg-gray-50 dark:bg-dark-card/50 opacity-80 cursor-not-allowed border-dashed' : 'ring-2 ring-primary/20'}`}
                                            readOnly={!isBalanceEditable}
                                            tabIndex={isBalanceEditable ? 0 : -1}
                                            placeholder="0.00"
                                        />
                                        <div className="absolute top-1/2 -translate-y-1/2 right-4">
                                            <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded ${isBalanceEditable ? 'bg-negative text-white' : 'bg-positive/10 text-positive'}`}>
                                                {isBalanceEditable ? 'Manual' : 'System Auto'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                                <div>
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">No. of Bricks Sold</label>
                                    <input type="number" value={bricksSold} onChange={(e) => setBricksSold(e.target.value)} placeholder={`Avail: ${formatNumber(finishedGoodsStock, 0)}`} className={`${inputClasses} font-mono text-lg`} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Price per Brick (Rs.)</label>
                                    <input type="number" step="0.01" value={pricePerBrick} onChange={(e) => setPricePerBrick(e.target.value)} placeholder="e.g., 9.50" className={`${inputClasses} font-mono text-lg`} />
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Total Sale Amount (Rs.)</label>
                                <input 
                                    type="number" 
                                    step="0.01" 
                                    value={amount} 
                                    readOnly
                                    tabIndex={-1}
                                    placeholder="Auto-calculated" 
                                    className={`${inputClasses} font-bold text-xl text-primary bg-gray-50 dark:bg-dark-card/50 cursor-not-allowed opacity-80 border-dashed`} 
                                />
                                <p className="text-[9px] text-text-muted mt-1 ml-1 uppercase tracking-tighter italic font-bold">Locked field: derived from bricks × price.</p>
                            </div>
                        </section>

                        <section className="space-y-4 pt-6 border-t border-border dark:border-dark-border">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-bold text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                                    Transport & Logistics
                                    <span className="text-[10px] uppercase font-bold text-negative ml-2 tracking-tighter">Vehicle Required *</span>
                                </h3>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Assigned Vehicle *</label>
                                        <div className="flex gap-2">
                                            <div className="flex-1 relative">
                                                <select 
                                                    value={vehicleId} 
                                                    onChange={e => setVehicleId(e.target.value)} 
                                                    className={`${inputClasses} ${!vehicleId && 'border-negative/50 bg-negative/5'}`}
                                                >
                                                    <option value="">-- Select Vehicle --</option>
                                                    {state.vehicles.map(v => (
                                                        <option key={v.id} value={v.id}>
                                                            {v.vehicleNumber} {v.vehicleType ? `(${v.vehicleType})` : ''}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <button 
                                                type="button"
                                                onClick={() => setIsManageVehiclesOpen(true)}
                                                className="px-4 py-2 bg-gray-50 dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl text-[10px] font-bold uppercase tracking-widest text-text-muted hover:text-primary transition-all flex items-center gap-2 shadow-sm"
                                            >
                                                Manage
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5 ml-1">
                                            <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest">Driver</label>
                                            <div className="group relative">
                                                <InfoIcon className="text-text-muted cursor-help" />
                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 hidden group-hover:block bg-text-primary text-white text-[10px] p-2 rounded-lg z-20 shadow-xl">
                                                    Optional. Select a driver from your worker list.
                                                </div>
                                            </div>
                                        </div>
                                        <select 
                                            value={driverId} 
                                            onChange={e => setDriverId(e.target.value)} 
                                            className={inputClasses}
                                        >
                                            <option value="">Select Driver (Optional)</option>
                                            {availableDrivers.length > 0 ? (
                                                availableDrivers.map(d => (
                                                    <option key={d.id} value={d.id}>
                                                        {d.name} {d.designation ? `(${d.designation})` : ''}
                                                    </option>
                                                ))
                                            ) : (
                                                <optgroup label="No Drivers found. Showing all workers:">
                                                    {state.workers.map(w => (
                                                        <option key={w.id} value={w.id}>{w.name}</option>
                                                    ))}
                                                </optgroup>
                                            )}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="space-y-4 pt-6 border-t border-border dark:border-dark-border">
                            <h3 className="text-xs font-bold text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center justify-between">
                                <span>Labor Assignment</span>
                                <span className="text-[10px] uppercase font-bold text-negative tracking-tighter">Required *</span>
                            </h3>
                            <div>
                                <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Labor Type</label>
                                <select 
                                    value={labourType} 
                                    onChange={e => setLabourType(e.target.value as LabourType)} 
                                    className={`${inputClasses} ${labourType === 'Nil' && 'border-negative/50 bg-negative/5'}`}
                                >
                                    {LABOUR_TYPE_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                                </select>
                            </div>
                            
                            <motion.div 
                                initial={false}
                                animate={{ 
                                    opacity: (labourType !== 'Nil' && labourType !== 'Crane') ? 1 : (labourType === 'Crane' ? 0.3 : 0.5), 
                                    height: labourType === 'Crane' ? 0 : 'auto',
                                    visibility: labourType === 'Crane' ? 'hidden' : 'visible'
                                }}
                                className="space-y-4 overflow-hidden"
                            >
                                <div>
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Piece Rate (₹)</label>
                                    <input type="number" step="0.01" value={pieceRate} onChange={e => setPieceRate(e.target.value)} className={`${inputClasses} font-mono`} disabled={labourType === 'Nil' || labourType === 'Crane'} />
                                    <p className="text-[9px] text-text-muted mt-1 ml-1 font-bold uppercase tracking-tighter italic">System auto-suggests the last used rate for {labourType}.</p>
                                </div>
                                <div className="space-y-3">
                                    <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Assign by Group</label>
                                    <select 
                                        onChange={(e) => handleGroupSelect(e.target.value)} 
                                        className={inputClasses}
                                        disabled={labourType === 'Nil' || labourType === 'Crane'}
                                    >
                                        <option value="">-- Auto-Assign Group --</option>
                                        {sortedWorkerGroups.map(group => <option key={group.id} value={group.id}>{group.groupName}</option>)}
                                    </select>
                                    <div className={`max-h-[150px] overflow-y-auto border border-border dark:border-dark-border rounded-xl bg-gray-50/30 dark:bg-dark-content-area custom-scrollbar shadow-inner ${labourType === 'Nil' && 'opacity-50 pointer-events-none'}`}>
                                        <ul className="divide-y divide-border/50 dark:divide-dark-border/50">
                                            {filteredAvailableWorkers.map(worker => (
                                                <li key={worker.id} className="flex items-center justify-between p-3 hover:bg-white dark:hover:bg-dark-row-alt/30 transition-colors">
                                                    <label className="flex items-center gap-3 flex-1 cursor-pointer">
                                                        <Checkbox checked={assignedWorkers.some(aw => aw.worker_id === worker.id)} onChange={() => toggleWorkerAssignment(worker)} />
                                                        <div className="text-xs font-bold text-text-primary dark:text-dark-text-primary">
                                                            {worker.name}
                                                            <span className="text-[10px] text-text-muted dark:text-dark-text-secondary block font-bold uppercase tracking-tighter">{workerDetailsMap.get(worker.id)?.group.groupName || 'No Group'}</span>
                                                        </div>
                                                    </label>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                                <div className={`p-4 bg-gray-50 dark:bg-dark-content-area/50 border border-border dark:border-dark-border rounded-xl mt-4 shadow-inner ${assignedWorkers.length === 0 && labourType !== 'Nil' && labourType !== 'Crane' ? 'border-negative/50 bg-negative/5' : ''}`}>
                                    <h4 className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest flex items-center justify-between mb-3">
                                        <span>Assigned Workers ({assignedWorkers.length})</span>
                                        {assignedWorkers.length > 0 && <button type="button" onClick={clearAllAssignedWorkers} className="text-negative hover:text-negative/80 text-[10px] font-bold uppercase tracking-widest transition-colors">Clear All</button>}
                                    </h4>
                                    <div className="mt-2 text-sm max-h-[100px] overflow-y-auto custom-scrollbar">
                                        <ul className="space-y-2">
                                            {assignedWorkers.length === 0 && labourType !== 'Nil' && labourType !== 'Crane' ? (
                                                <li className="text-negative font-bold text-[10px] uppercase tracking-widest italic">Assign workers to this delivery.</li>
                                            ) : (
                                                assignedWorkers.map(aw => (
                                                    <li key={aw.worker_id} className="flex justify-between items-center text-text-primary dark:text-dark-text-primary bg-white dark:bg-dark-card p-2 rounded-lg border border-border dark:border-dark-border shadow-sm">
                                                        <span className="font-bold text-xs">{aw.worker_name} <span className="text-[10px] text-text-muted">({aw.group_name})</span></span>
                                                        <button type="button" onClick={() => removeAssignedWorker(aw.worker_id)} className="p-1 rounded-full hover:bg-negative/10 text-negative transition-colors"><XIcon className="w-3.5 h-3.5"/></button>
                                                    </li>
                                                ))
                                            )}
                                        </ul>
                                    </div>
                                </div>
                            </motion.div>
                        </section>
                    </form>

                    <aside className="md:col-span-2 space-y-4">
                        <InfoCard title="Inventory Snapshot">
                            <Stat label="Finished Bricks" value={`${formatNumber(finishedGoodsStock, 0)} bricks`} />
                            <Stat label="Avg. Cost" value={formatCurrency(avgCOGSPerBrick)} valueClassName="text-warning"/>
                        </InfoCard>
                        {saleSummary && (
                            <InfoCard title="Profitability Preview" className="bg-positive/5 border-positive/20">
                                <Stat label="Est. Profit" value={formatCurrency(saleSummary.estimatedProfit)} valueClassName="text-positive text-xl" />
                                <Stat label="Markup" value={`${saleSummary.profitMarkup.toFixed(1)}%`} />
                            </InfoCard>
                        )}
                        <div className="p-5 rounded-2xl bg-primary/5 border border-primary/10 dark:border-primary/20">
                            <h4 className="text-[10px] font-bold uppercase text-primary tracking-[0.2em] mb-3">Policy Note</h4>
                            <p className="text-[11px] leading-relaxed text-text-secondary dark:text-dark-text-secondary font-medium">
                                FlyAsh ERP requires a valid <strong>Transport Vehicle</strong> and <strong>Labor Team</strong> to be assigned to every sale to ensure accurate delivery tracking and payroll calculations.
                                <br/><br/>
                                <em className="text-text-muted">Note: If 'Crane' is selected, piece rates and worker assignments are optional. A <strong>Driver</strong> can also be assigned for accountability.</em>
                            </p>
                        </div>
                    </aside>
                </div>
            </Modal>

            {isManageVehiclesOpen && (
                <ManageVehiclesModal 
                    isOpen={isManageVehiclesOpen} 
                    onClose={() => setIsManageVehiclesOpen(false)} 
                    appState={appState} 
                />
            )}
        </>
    );
};