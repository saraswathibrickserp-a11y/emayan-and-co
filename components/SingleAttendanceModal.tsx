
import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, AttendanceRecord, AttendanceStatus, ATTENDANCE_STATUSES } from '../types';
import { toast } from '../utils/toast';
import { getTodayDateString } from '../utils/formatters';

interface SingleAttendanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    recordToEdit?: AttendanceRecord | null;
}

export const SingleAttendanceModal: React.FC<SingleAttendanceModalProps> = ({ isOpen, onClose, appState, recordToEdit }) => {
    const { state, upsertAttendanceRecord } = appState;
    const isEditMode = !!recordToEdit;

    const [date, setDate] = useState('');
    const [workerId, setWorkerId] = useState('');
    const [status, setStatus] = useState<AttendanceStatus>('Present');
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (recordToEdit) {
            setDate(recordToEdit.date);
            setWorkerId(recordToEdit.workerId);
            setStatus(recordToEdit.status);
            setNotes(recordToEdit.notes || '');
        } else {
            setDate(getTodayDateString());
            setWorkerId('');
            setStatus('Present');
            setNotes('');
        }
    }, [recordToEdit, isOpen]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!workerId) {
            toast('Please select a worker.', 'error');
            return;
        }
        setIsSaving(true);
        
        // Find existing record to get its ID for an update.
        // `upsert` in useAppState will handle creation if no match is found.
        const existingRecord = state.attendanceRecords.find(r => r.date === date && r.workerId === workerId);
        
        // FIX: Added missing source property to upsertAttendanceRecord call.
        upsertAttendanceRecord({
            ...(isEditMode && recordToEdit ? { id: recordToEdit.id } : {}),
            ...(existingRecord ? { id: existingRecord.id } : {}),
            date,
            workerId,
            status,
            notes,
            source: 'Manual'
        });
        
        setTimeout(() => {
            toast(`Attendance ${isEditMode ? 'updated' : 'added'} successfully!`, 'success');
            setIsSaving(false);
            onClose();
        }, 300);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Attendance Record' : 'Add Attendance Record'}
            size="lg"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                    <button type="submit" form="single-attendance-form" disabled={isSaving} className="bg-primary text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Record'}
                    </button>
                </>
            }
        >
            <form id="single-attendance-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} required />
                    </div>
                    <div>
                        <label className="text-sm">Worker</label>
                        <select value={workerId} onChange={e => setWorkerId(e.target.value)} className={inputClasses} required disabled={isEditMode}>
                            <option value="">-- Select Worker --</option>
                            {state.workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="text-sm">Status</label>
                    <select value={status} onChange={e => setStatus(e.target.value as AttendanceStatus)} className={inputClasses}>
                        {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div>
                    <label className="text-sm">Notes</label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} />
                </div>
            </form>
        </Modal>
    );
};
