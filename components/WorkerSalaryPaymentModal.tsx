import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, Worker, WorkerSalaryBreakdown, SalaryRecord } from '../types';
import { formatCurrency, formatDate, getTodayDateString, formatNumber } from '../utils/formatters';
import { toast } from '../utils/toast';

interface WorkerSalaryPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  worker: Worker;
  appState: AppStateHook;
  onPaymentSuccess: () => void;
}

export const WorkerSalaryPaymentModal: React.FC<WorkerSalaryPaymentModalProps> = ({ isOpen, onClose, worker, appState, onPaymentSuccess }) => {
  const { addSalaryRecord } = appState;
  const [loading, setLoading] = useState(true);
  const [salaryDetails, setSalaryDetails] = useState<WorkerSalaryBreakdown | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [advanceDeductionAmount, setAdvanceDeductionAmount] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(getTodayDateString());
  const [notes, setNotes] = useState<string>('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  useEffect(() => {
    if (!isOpen || !worker) return;

    setLoading(true);
    setError(null);
    appState.getWorkerSalaryDetails(worker.id)
      .then((details) => {
        setSalaryDetails(details);
        if (details) {
          const defaultDeduction = Math.min(
            details.currentUnpaidGrossEarnings || 0,
            details.advanceBalance || 0
          );
          setAdvanceDeductionAmount(defaultDeduction > 0 ? defaultDeduction.toFixed(2) : '0');
        } else {
          setAdvanceDeductionAmount('0');
        }
      })
      .catch((err) => {
        console.error("Failed to fetch worker salary details:", err);
        setError("Failed to load salary details for payment.");
        toast("Failed to load worker salary details.", "error");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, worker, appState]);

  const parsedAdvanceDeduction = parseFloat(advanceDeductionAmount) || 0;
  const grossSalary = salaryDetails?.currentUnpaidGrossEarnings || 0; 
  const advanceBalance = salaryDetails?.advanceBalance || 0;
  const netPayable = grossSalary - parsedAdvanceDeduction;

  const handlePaySalary = async () => {
    if (!salaryDetails) {
      toast('Salary details not loaded.', 'error');
      return;
    }
    if (grossSalary <= 0) {
      toast('No salary earned for this period to pay.', 'warning');
      return;
    }
    if (parsedAdvanceDeduction < 0) {
      toast('Advance deduction cannot be negative.', 'warning');
      return;
    }
    if (parsedAdvanceDeduction > advanceBalance + 0.01) {
      toast('Deduction amount cannot exceed the advance balance.', 'warning');
      return;
    }
    if (parsedAdvanceDeduction > grossSalary + 0.01) {
      toast('Deduction amount cannot exceed the earned gross salary for this period.', 'warning');
      return;
    }
    
    setIsProcessingPayment(true);
    try {
      const paymentRecord: Omit<SalaryRecord, 'id' | 'workers'> = {
        worker_id: worker.id,
        date: paymentDate,
        gross_salary: grossSalary,
        advance_deducted: parsedAdvanceDeduction,
        salary: netPayable,
      };
      await addSalaryRecord(paymentRecord);
      toast('Salary payment recorded successfully!', 'success');
      onPaymentSuccess();
    } catch (err: any) {
      console.error("Error recording salary payment:", err);
      toast(err.message || 'Failed to record salary payment.', 'error');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const inputClasses = "block w-full px-4 py-2.5 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl text-text-primary dark:text-dark-text-primary focus:ring-2 focus:ring-primary/50 outline-none transition-all";
  const labelClass = "block text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1.5 ml-1";

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Pay Salary — ${worker.name}`}
      size="2xl"
      footer={
        <div className="flex gap-3 w-full sm:w-auto">
          <button 
            type="button" 
            onClick={onClose} 
            className="flex-1 sm:flex-none px-6 py-2 border border-border dark:border-dark-border rounded-lg font-medium text-text-secondary dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-border transition-colors"
            disabled={isProcessingPayment}
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={handlePaySalary} 
            disabled={isProcessingPayment || !salaryDetails || grossSalary <= 0}
            className="flex-1 sm:flex-none bg-primary text-white font-bold py-2 px-8 rounded-lg hover:bg-primary-hover shadow-glow-primary disabled:opacity-50 flex items-center justify-center min-w-[120px]"
          >
            {isProcessingPayment ? <Spinner className="w-5 h-5" /> : 'Pay Salary'}
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center">
          <Spinner className="w-8 h-8 text-primary mx-auto mb-4" />
          <p className="text-text-secondary">Loading salary details...</p>
        </div>
      ) : error ? (
        <div className="py-12 text-center text-negative dark:text-dark-negative">{error}</div>
      ) : !salaryDetails ? (
        <div className="py-12 text-center text-text-secondary">No salary details available.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="p-4 bg-gray-50 dark:bg-dark-content-area/50 rounded-xl border border-border dark:border-dark-border space-y-1">
              <h3 className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2">Worker Summary</h3>
              <p className="text-lg font-bold text-text-primary dark:text-dark-text-primary">{worker.name}</p>
              <p className="text-sm text-text-secondary dark:text-dark-text-secondary">Group: {salaryDetails.group?.groupName || 'No Group'}</p>
              <p className="text-sm text-text-secondary dark:text-dark-text-secondary">Salary Mode: {worker.salaryMode || 'N/A'}</p>
            </div>

            <div className="p-4 bg-primary/5 dark:bg-dark-primary/10 rounded-xl border border-primary/20 dark:border-dark-primary/30 space-y-2">
              <h3 className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Earnings Breakdown</h3>
              <div className="flex justify-between items-center py-1">
                <span className="text-sm text-text-secondary dark:text-dark-text-secondary">Production:</span>
                <span className="font-mono font-bold text-sm text-text-primary dark:text-dark-text-primary">{formatCurrency(salaryDetails.totalProductionSalary)}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-sm text-text-secondary dark:text-dark-text-secondary">Sales:</span>
                <span className="font-mono font-bold text-sm text-text-primary dark:text-dark-text-primary">{formatCurrency(salaryDetails.totalSalesSalary)}</span>
              </div>
               <div className="flex justify-between items-center py-1">
                <span className="text-sm text-text-secondary dark:text-dark-text-secondary">Attendance:</span>
                <span className="font-mono font-bold text-sm text-text-primary dark:text-dark-text-primary">{formatCurrency(salaryDetails.totalAttendanceEarnings)}</span>
              </div>
              <div className="border-t border-primary/30 dark:border-dark-primary/30 my-2"></div>
              <div className="flex justify-between items-center py-1">
                <span className="text-base font-bold text-text-primary dark:text-dark-text-primary">Total Earned:</span>
                <span className="font-mono font-bold text-base text-primary dark:text-dark-text-primary">{formatCurrency(grossSalary)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-100 dark:bg-dark-content-area/50 rounded-lg border border-border dark:border-dark-border">
                <span className="text-xs font-bold text-text-secondary uppercase tracking-widest">Advance Balance</span>
                <span className={`font-mono font-bold text-base ${advanceBalance > 0 ? 'text-negative dark:text-dark-negative' : 'text-positive dark:text-dark-positive'}`}>
                  {formatCurrency(advanceBalance)}
                </span>
              </div>
              
              <div>
                <label className={labelClass}>Advance Deduction (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={advanceDeductionAmount}
                  onChange={e => setAdvanceDeductionAmount(e.target.value)}
                  className={`${inputClasses} font-mono font-bold text-lg`}
                  placeholder="0.00"
                />
                {(parsedAdvanceDeduction > advanceBalance + 0.01 || parsedAdvanceDeduction > grossSalary + 0.01) && (
                  <p className="text-[10px] text-negative dark:text-dark-negative mt-1 font-bold">
                    Deduction exceeds earned salary or advance balance.
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-dark-content-area/30 rounded-2xl border border-border dark:border-dark-border space-y-4">
              <div>
                <label className={labelClass}>Payment Date</label>
                <input 
                  type="date" 
                  value={paymentDate} 
                  onChange={e => setPaymentDate(e.target.value)} 
                  className={inputClasses} 
                  required 
                />
              </div>
              <div>
                <label className={labelClass}>Notes (Optional)</label>
                <textarea 
                  value={notes} 
                  onChange={e => setNotes(e.target.value)} 
                  className={`${inputClasses} resize-none text-xs`}
                  rows={2}
                  placeholder="Payment ref, cheque number etc..."
                />
              </div>
            </div>

            <div className="pt-2">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                    <span className="text-[10px] font-black text-text-secondary uppercase tracking-widest">Final Amount to Pay</span>
                    <span className={`text-3xl font-black font-mono mt-1 ${netPayable < 0 ? 'text-negative' : 'text-positive'}`}>
                      {formatCurrency(netPayable)}
                    </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};