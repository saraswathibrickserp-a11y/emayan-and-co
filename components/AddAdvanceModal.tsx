

import React, { useState } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { toast } from '../utils/toast';

interface AddAdvanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  workerId: string;
  workerName: string;
  onAdvanceAdded?: () => void;
  addWorkerAdvance: (advance: { workerId: string; amount: number; date: string; notes?: string }) => Promise<void>;
}

export const AddAdvanceModal: React.FC<AddAdvanceModalProps> = ({ isOpen, onClose, workerId, workerName, onAdvanceAdded, addWorkerAdvance }) => {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [isSaving, setIsSaving] = useState(false);
  const [note, setNote] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      toast('Please enter a valid amount.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      await addWorkerAdvance({
        workerId: workerId, 
        amount: amt, 
        date: date, 
        notes: note.trim() 
      });
      
      if (onAdvanceAdded) onAdvanceAdded();
      onClose();
    } catch (err: any) {
      console.error("Advance save error:", err);
      toast(err.message || 'Could not save advance', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const inputClasses = "block w-full px-4 py-2.5 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl text-text-primary dark:text-dark-text-primary focus:ring-2 focus:ring-primary/50 outline-none transition-all";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Issue Advance: ${workerName}`}
      size="md"
      footer={
        <div className="flex gap-3 w-full sm:w-auto">
          <button 
            type="button" 
            onClick={onClose} 
            className="flex-1 sm:flex-none px-6 py-2 border border-border dark:border-dark-border rounded-lg font-medium text-text-secondary dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-border transition-colors"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            form="add-advance-form" 
            disabled={isSaving} 
            className="flex-1 sm:flex-none bg-primary text-white font-bold py-2 px-8 rounded-lg hover:bg-primary-hover shadow-glow-primary disabled:opacity-50 flex items-center justify-center min-w-[120px]"
          >
            {isSaving ? <Spinner className="w-5 h-5" /> : 'Confirm Payment'}
          </button>
        </div>
      }
    >
      <form id="add-advance-form" onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1.5 ml-1">Payment Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={e => setDate(e.target.value)} 
            className={inputClasses} 
            required 
          />
        </div>
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1.5 ml-1">Amount to Issue (₹)</label>
          <input 
            type="number" 
            min="1" 
            step="1" 
            value={amount} 
            onChange={e => setAmount(e.target.value)} 
            className={`${inputClasses} font-mono font-bold text-lg`} 
            placeholder="0.00"
            required 
            autoFocus
          />
        </div>
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1.5 ml-1">Notes / Remarks</label>
          <textarea 
            value={note} 
            onChange={e => setNote(e.target.value)} 
            className={`${inputClasses} resize-none`}
            placeholder="e.g. Festival advance, emergency medical..."
            rows={3}
          />
        </div>
      </form>
    </Modal>
  );
};