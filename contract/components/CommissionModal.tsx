
import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, Commission, CommissionType, CommissionStatus, PaymentMode } from '../types';
import { COMMISSION_TYPES, COMMISSION_STATUSES, PAYMENT_MODES } from '../constants';
import { useKeyboardEntry } from '../hooks/useKeyboardEntry';
import { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';
import { getYesterdayDateString } from '../utils/formatters';

interface CommissionModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    commissionToEdit?: Commission | null;
}

export const CommissionModal: React.FC<CommissionModalProps> = ({ isOpen, onClose, appState, project, commissionToEdit }) => {
    const isEditMode = !!commissionToEdit;
    const { addCommission, updateCommission } = appState;
    
    const containerRef = useRef<HTMLDivElement>(null);
    const dateInputRef = useRef<HTMLInputElement>(null);

    const [formState, setFormState] = useState({
        date: '',
        person_name: '',
        role: '',
        commission_type: CommissionType.FIXED,
        description: '',
        amount: '',
        status: CommissionStatus.PENDING,
        paid_date: null as string | null,
        payment_mode: null as PaymentMode | null,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        if (isEditMode && commissionToEdit) {
            setFormState({
                date: commissionToEdit.date,
                person_name: commissionToEdit.person_name,
                role: commissionToEdit.role || '',
                commission_type: commissionToEdit.commission_type,
                description: commissionToEdit.description,
                amount: String(commissionToEdit.amount),
                status: commissionToEdit.status,
                paid_date: commissionToEdit.paid_date,
                payment_mode: commissionToEdit.payment_mode,
            });
        } else {
            setFormState({
                date: getYesterdayDateString(),
                person_name: '',
                role: '',
                commission_type: CommissionType.FIXED,
                description: '',
                amount: '',
                status: CommissionStatus.PENDING,
                paid_date: null,
                payment_mode: null,
            });
        }
        setErrors({});
        setTimeout(() => dateInputRef.current?.focus(), 100);
    }, [isOpen, isEditMode, commissionToEdit]);
    
    useEffect(() => {
        if (formState.status === CommissionStatus.PAID && !formState.paid_date) {
            setFormState(prev => ({ ...prev, paid_date: getYesterdayDateString(), payment_mode: prev.payment_mode || PaymentMode.CASH }));
        } else if (formState.status === CommissionStatus.PENDING) {
            setFormState(prev => ({ ...prev, paid_date: null, payment_mode: null }));
        }
    }, [formState.status]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
        // Clear error when user types
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!formState.date) newErrors.date = "Date is required";
        if (!formState.person_name.trim()) newErrors.person_name = "Person name is required";
        if (!formState.amount) newErrors.amount = "Amount is required";
        else if (parseFloat(formState.amount) <= 0) newErrors.amount = "Amount must be greater than 0";
        
        if (formState.status === CommissionStatus.PAID) {
            if (!formState.paid_date) newErrors.paid_date = "Payment date is required when status is Paid";
            if (!formState.payment_mode) newErrors.payment_mode = "Payment mode is required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (closeModal: boolean = true) => {
        if (!validate()) return;

        setIsSaving(true);
        
        const commissionData = {
            project_id: project.id,
            date: formState.date,
            person_name: formState.person_name,
            role: formState.role,
            commission_type: formState.commission_type,
            description: formState.description,
            amount: parseFloat(formState.amount) || 0,
            status: formState.status,
            paid_date: formState.status === CommissionStatus.PAID ? formState.paid_date : null,
            payment_mode: formState.status === CommissionStatus.PAID ? formState.payment_mode : null,
        };

        setTimeout(() => {
            if (isEditMode) {
                updateCommission({ ...commissionToEdit!, ...commissionData });
            } else {
                addCommission(commissionData);
            }
            setIsSaving(false);
            if(closeModal) {
                onClose();
            } else {
                setFormState(prev => ({...prev, person_name: '', amount: '', description: ''}));
                if(dateInputRef.current) dateInputRef.current.focus();
            }
        }, 500);
    };
    
    useKeyboardEntry(containerRef, {
        onAdd: () => handleSubmit(false),
        onSubmit: () => handleSubmit(true),
        onClose
    });

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50 focus:bg-gov-orange/5 transition-all";
    const errorInputClasses = "border-red-500 focus:ring-red-500/50";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isEditMode ? 'Edit Commission' : 'New Commission Entry'} size="3xl"
            footer={<>
                <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button type="button" onClick={() => handleSubmit(true)} disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity min-w-[120px]">
                    {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Entry'}
                </button>
            </>}
        >
            <div ref={containerRef} className="relative pt-6">
                <KeyboardShortcutsHelp className="absolute top-0 right-0 z-10" />
                <form id="commission-form" onSubmit={(e) => { e.preventDefault(); handleSubmit(true); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Date*</label>
                            <input ref={dateInputRef} type="date" name="date" value={formState.date} onChange={handleChange} className={`${inputClasses} ${errors.date && errorInputClasses}`} />
                            {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Person Name*</label>
                            <input type="text" name="person_name" value={formState.person_name} onChange={handleChange} className={`${inputClasses} ${errors.person_name && errorInputClasses}`} placeholder="Enter name" />
                            {errors.person_name && <p className="text-xs text-red-500 mt-1">{errors.person_name}</p>}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Role / Designation</label>
                        <input name="role" value={formState.role} onChange={handleChange} className={inputClasses} placeholder="e.g. Broker, Agent"/>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Commission Type</label>
                            <select name="commission_type" value={formState.commission_type} onChange={handleChange} className={inputClasses}>
                                {COMMISSION_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Amount (₹)*</label>
                            <input name="amount" type="number" value={formState.amount} onChange={handleChange} className={`${inputClasses} ${errors.amount && errorInputClasses}`} placeholder="0.00" />
                            {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount}</p>}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <textarea name="description" value={formState.description} onChange={handleChange} rows={2} className={inputClasses} placeholder="Details about the commission..."/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Status</label>
                        <select name="status" value={formState.status} onChange={handleChange} className={inputClasses}>
                            {COMMISSION_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    {formState.status === CommissionStatus.PAID && (
                        <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div>
                                <label className="block text-sm font-medium mb-1">Payment Date*</label>
                                <input name="paid_date" type="date" value={formState.paid_date || ''} onChange={handleChange} className={`${inputClasses} ${errors.paid_date && errorInputClasses}`} />
                                {errors.paid_date && <p className="text-xs text-red-500 mt-1">{errors.paid_date}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Payment Mode*</label>
                                <select name="payment_mode" value={formState.payment_mode || ''} onChange={handleChange} className={`${inputClasses} ${errors.payment_mode && errorInputClasses}`}>
                                    {PAYMENT_MODES.map(m=><option key={m} value={m}>{m}</option>)}
                                </select>
                                {errors.payment_mode && <p className="text-xs text-red-500 mt-1">{errors.payment_mode}</p>}
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </Modal>
    );
};
