import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, Worker, WorkerStatus, SalaryMode } from '../types';
import { toast } from '../utils/toast';
import { getTodayDateString } from '../utils/formatters';

interface WorkerMasterModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    workerToEdit?: Worker | null;
}

export const WorkerMasterModal: React.FC<WorkerMasterModalProps> = ({ isOpen, onClose, appState, workerToEdit }) => {
    const { addWorker, updateWorker, state } = appState;
    const isEditMode = !!workerToEdit;

    const [formState, setFormState] = useState({
        name: '',
        mobile: '',
        address: '',
        designation: '',
        joiningDate: getTodayDateString(),
        status: 'ACTIVE' as WorkerStatus,
        openingAdvance: '0',
        salaryMode: 'REGULAR' as SalaryMode,
        dailyWage: '0',
        pieceRate: '0',
    });

    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (workerToEdit) {
            setFormState({
                name: workerToEdit.name,
                mobile: workerToEdit.mobile || '',
                address: workerToEdit.address || '',
                designation: workerToEdit.designation || '',
                joiningDate: workerToEdit.joiningDate,
                status: workerToEdit.status,
                openingAdvance: String(workerToEdit.openingAdvance),
                salaryMode: workerToEdit.salaryMode || 'REGULAR',
                dailyWage: String(workerToEdit.dailyWage || 0),
                pieceRate: String(workerToEdit.pieceRate || 0),
            });
        } else {
            setFormState({
                name: '',
                mobile: '',
                address: '',
                designation: '',
                joiningDate: getTodayDateString(),
                status: 'ACTIVE',
                openingAdvance: '0',
                salaryMode: 'REGULAR',
                dailyWage: '0',
                pieceRate: '0',
            });
        }
    }, [workerToEdit, isOpen]);

    const handleFieldChange = (name: string, value: string) => (
        setFormState((prev) => {
            const next = { ...prev };
            (next as any)[name] = value;
            return next;
        })
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const rawName = formState.name.trim();
        if (!rawName) {
            toast('Name is required.', 'warning');
            return;
        }

        setIsSaving(true);
        
        const payload = {
            name: rawName,
            mobile: formState.mobile,
            address: formState.address,
            designation: formState.designation,
            joiningDate: formState.joiningDate,
            status: formState.status,
            openingAdvance: parseFloat(formState.openingAdvance) || 0,
            salaryMode: formState.salaryMode,
            dailyWage: formState.salaryMode === 'REGULAR' ? (parseFloat(formState.dailyWage) || 0) : 0,
            pieceRate: formState.salaryMode === 'PIECE_RATE' ? (parseFloat(formState.pieceRate) || 0) : 0,
        };

        setTimeout(() => {
            if (isEditMode && workerToEdit) {
                updateWorker({
                    id: workerToEdit.id,
                    workerId: workerToEdit.workerId,
                    createdAt: workerToEdit.createdAt,
                    name: payload.name,
                    mobile: payload.mobile,
                    address: payload.address,
                    designation: payload.designation,
                    groupId: workerToEdit.groupId, // Preserving group ref if it exists
                    joiningDate: payload.joiningDate,
                    status: payload.status,
                    openingAdvance: payload.openingAdvance,
                    salaryMode: payload.salaryMode,
                    dailyWage: payload.dailyWage,
                    pieceRate: payload.pieceRate,
                });
            } else {
                addWorker({
                    name: payload.name,
                    mobile: payload.mobile,
                    address: payload.address,
                    designation: payload.designation,
                    joiningDate: payload.joiningDate,
                    status: payload.status,
                    openingAdvance: payload.openingAdvance,
                    salaryMode: payload.salaryMode,
                    dailyWage: payload.dailyWage,
                    pieceRate: payload.pieceRate,
                });
            }
            setIsSaving(false);
            onClose();
        }, 300);
    };

    const inputClasses = "block w-full px-3 py-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text-primary focus:ring-2 focus:ring-primary/50 outline-none transition-all text-sm";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Worker Profile' : 'Register New Worker'}
            size="2xl"
            footer={
                <>
                    <button onClick={onClose} className="px-6 py-2 border border-border dark:border-dark-border rounded-lg font-medium text-text-secondary hover:bg-gray-50 dark:hover:bg-dark-border transition-colors">Cancel</button>
                    <button onClick={handleSubmit} disabled={isSaving} className="bg-primary text-white font-bold py-2 px-8 rounded-lg hover:bg-primary-hover shadow-md disabled:opacity-50 flex items-center gap-2">
                        {isSaving && <Spinner className="w-4 h-4" />}
                        {isEditMode ? 'Update Profile' : 'Register Worker'}
                    </button>
                </>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Full Name</label>
                        <input type="text" value={formState.name} onChange={(e) => handleFieldChange('name', e.target.value)} className={inputClasses} placeholder="Enter worker's legal name" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Phone Number</label>
                        <input type="tel" value={formState.mobile} onChange={(e) => handleFieldChange('mobile', e.target.value)} className={inputClasses} placeholder="+91 ..." />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Designation / Role</label>
                        <input type="text" value={formState.designation} onChange={(e) => handleFieldChange('designation', e.target.value)} className={inputClasses} placeholder="e.g. Moulder, Loader, Staff" />
                    </div>
                    
                    <div className="md:col-span-2 border-t dark:border-dark-border pt-4 mt-2">
                        <label className="block text-xs font-black text-primary uppercase tracking-[0.2em] mb-4">Salary Configuration</label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Salary Payment Mode</label>
                                <div className="flex gap-2">
                                    <button 
                                        type="button"
                                        onClick={() => handleFieldChange('salaryMode', 'REGULAR')}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${formState.salaryMode === 'REGULAR' ? 'bg-primary text-white shadow-lg' : 'bg-gray-100 dark:bg-dark-content-area text-text-secondary border border-border dark:border-dark-border'}`}
                                    >
                                        Daily Wage
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => handleFieldChange('salaryMode', 'PIECE_RATE')}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${formState.salaryMode === 'PIECE_RATE' ? 'bg-primary text-white shadow-lg' : 'bg-gray-100 dark:bg-dark-content-area text-text-secondary border border-border dark:border-dark-border'}`}
                                    >
                                        Piece Rate
                                    </button>
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">
                                    {formState.salaryMode === 'REGULAR' ? 'Daily Wage Amount (₹)' : 'Rate per Brick (₹)'}
                                </label>
                                <input 
                                    type="number" 
                                    value={formState.salaryMode === 'REGULAR' ? formState.dailyWage : formState.pieceRate} 
                                    onChange={(e) => handleFieldChange(formState.salaryMode === 'REGULAR' ? 'dailyWage' : 'pieceRate', e.target.value)} 
                                    className={`${inputClasses} font-mono font-bold text-base`}
                                    placeholder="0.00" 
                                />
                            </div>
                        </div>
                    </div>

                    <div className="md:col-span-1 border-t dark:border-dark-border pt-4">
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Joining Date</label>
                        <input type="date" value={formState.joiningDate} onChange={(e) => handleFieldChange('joiningDate', e.target.value)} className={inputClasses} />
                    </div>
                    <div className="md:col-span-1 border-t dark:border-dark-border pt-4">
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Account Status</label>
                        <select value={formState.status} onChange={(e) => handleFieldChange('status', e.target.value as WorkerStatus)} className={inputClasses}>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive / Resigned</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Initial Advance / Balance (₹)</label>
                        <input type="number" value={formState.openingAdvance} onChange={(e) => handleFieldChange('openingAdvance', e.target.value)} className={inputClasses} placeholder="0.00" />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Address / Permanent Residency</label>
                        <textarea value={formState.address} onChange={(e) => handleFieldChange('address', e.target.value)} rows={2} className={inputClasses} placeholder="Enter full address details"></textarea>
                    </div>
                </div>
            </form>
        </Modal>
    );
};