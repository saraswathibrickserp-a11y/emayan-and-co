
import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, Bill, Deduction, BillStatus, AttachmentOwner } from '../types';
import { BILL_TYPES, BILL_STATUSES, SUBMITTED_TO_OPTIONS, DOCUMENT_CATEGORIES } from '../constants';
import { formatCurrency, getYesterdayDateString } from '../utils/formatters';

interface BillModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    billToEdit?: Bill | null;
}

const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

export const BillModal: React.FC<BillModalProps> = ({ isOpen, onClose, appState, project, billToEdit }) => {
    const isEditMode = !!billToEdit;
    const { state, addBill, updateBill } = appState;
    
    const [formState, setFormState] = useState({
        bill_number: '',
        bill_date: '',
        work_description: '',
        bill_amount: '',
        remarks: '',
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        if (isEditMode && billToEdit) {
            setFormState({
                bill_number: billToEdit.bill_number,
                bill_date: billToEdit.bill_date,
                work_description: billToEdit.work_description,
                bill_amount: String(billToEdit.bill_amount),
                remarks: billToEdit.remarks || '',
            });
        } else {
            const nextBillNum = state.bills.filter(b => b.project_id === project.id).length + 1;
            setFormState({
                bill_number: `BILL-${String(nextBillNum).padStart(3, '0')}`,
                bill_date: getYesterdayDateString(),
                work_description: '',
                bill_amount: '',
                remarks: '',
            });
        }
    }, [isOpen, isEditMode, billToEdit, project, state.bills]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        
        const billVal = parseFloat(formState.bill_amount) || 0;

        // Currently assuming 0 deductions as UI for deductions is not present in this modal.
        // In a full implementation, we would sum deductions here.
        const netPayable = billVal; 

        const billData = {
            project_id: project.id,
            bill_number: formState.bill_number,
            bill_date: formState.bill_date,
            work_description: formState.work_description,
            bill_amount: billVal,
            net_payable_amount: netPayable,
            remarks: formState.remarks,
            // Preserve existing fields if editing, ensuring we don't wipe them if they aren't in formState
            deductions: isEditMode && billToEdit ? billToEdit.deductions : [],
            payment_status: isEditMode && billToEdit ? billToEdit.payment_status : 'Pending',
        };
        
        setTimeout(() => {
            if (isEditMode) {
                // When updating, we cast to any or Partial<Bill> to satisfy the updateBill signature which expects a Bill object
                updateBill({ ...billToEdit, ...billData } as any, []); 
            } else {
                addBill(billData as any, []); 
            }
            setIsSaving(false);
            onClose();
        }, 500);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-gov-blue/50";
    const labelClasses = "block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isEditMode ? 'Edit Bill' : 'New Bill'} fullScreen
            footer={<>
                <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg text-sm">Cancel</button>
                <button type="submit" form="bill-form" disabled={isSaving} className="bg-gov-blue text-white font-semibold py-2 px-4 rounded-lg min-w-[120px] text-sm">
                    {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Create Bill'}
                </button>
            </>}
        >
            <form id="bill-form" onSubmit={handleSubmit} className="space-y-3 max-w-[800px] mx-auto pt-2">
                 <div className="grid grid-cols-2 gap-3">
                    <div><label className={labelClasses}>Bill Number</label><input name="bill_number" value={formState.bill_number} onChange={handleChange} className={inputClasses} required/></div>
                    <div><label className={labelClasses}>Bill Date</label><input name="bill_date" type="date" value={formState.bill_date} onChange={handleChange} className={inputClasses} required/></div>
                </div>
                <div><label className={labelClasses}>Work Description</label><textarea name="work_description" value={formState.work_description} onChange={handleChange} rows={3} className={inputClasses} placeholder="Details of work billed..."/></div>
                <div><label className={labelClasses}>Bill Amount (₹)</label><input name="bill_amount" type="number" step="0.01" value={formState.bill_amount} onChange={handleChange} className={`${inputClasses} font-bold text-gov-blue`} required placeholder="0.00"/></div>
                
                {/* Note: Net payable logic is simplified here. In full version, deductions UI would go here. */}
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-xs text-gray-600 dark:text-gray-400">
                    Net Payable will be set to Bill Amount ({formatCurrency(parseFloat(formState.bill_amount)||0)})
                </div>

                <div><label className={labelClasses}>Remarks</label><textarea name="remarks" value={formState.remarks} onChange={handleChange} rows={2} className={inputClasses}/></div>
            </form>
        </Modal>
    );
};
