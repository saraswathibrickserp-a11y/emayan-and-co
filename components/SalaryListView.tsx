import React, { useState, useEffect, useCallback } from 'react';
import { Card } from './Card';
import { AddAdvanceModal } from './AddAdvanceModal';
import { AdvanceHistoryModal } from './AdvanceHistoryModal';
import { formatCurrency } from '../utils/formatters';
import { AppStateHook } from '../types';
import { Spinner } from '../components/Spinner';
import { toast } from '../utils/toast';

interface SalaryListViewProps {
  date: string;
  onClose: () => void;
  records: any[]; 
  loading?: boolean;
  error?: string | null;
  refresh?: () => void;
  workers: any[]; 
  appState: AppStateHook;
}

export const SalaryListView: React.FC<SalaryListViewProps> = ({ date, onClose, records, loading, error, refresh, workers, appState }) => {
  const [advanceModalWorker, setAdvanceModalWorker] = useState<any | null>(null);
  const [historyModalWorker, setHistoryModalWorker] = useState<any | null>(null);
  
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editRow, setEditRow] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [addRow, setAddRow] = useState<any>({ worker_id: '', salary: '', advance_deducted: '' });

  const [currentWorkerBalance, setCurrentWorkerBalance] = useState<number>(0);
  const [isFetchingBalance, setIsFetchingBalance] = useState(false);

  const updateBalanceForWorker = useCallback(async (workerId: string) => {
    if (!workerId) {
        setCurrentWorkerBalance(0);
        return;
    }
    setIsFetchingBalance(true);
    try {
      const balance = await appState.getWorkerAdvanceBalance(workerId);
      setCurrentWorkerBalance(balance);
    } catch (e) {
        console.error("Failed to fetch balance", e);
        toast('Failed to fetch worker advance balance.', 'error');
    } finally {
        setIsFetchingBalance(false);
    }
  }, [appState]);

  useEffect(() => {
    if (addRow.worker_id) updateBalanceForWorker(addRow.worker_id);
  }, [addRow.worker_id, updateBalanceForWorker]);

  const handleDelete = async (recordId: string, workerName: string) => {
    const isConfirmed = window.confirm(`Permanently remove the payout for ${workerName}?`);
    if (!isConfirmed) return;
    
    setIsDeleting(recordId);
    try {
      const success = await appState.deleteSalaryRecordLocal(recordId);
      
      if (success) {
        if (refresh) {
          await refresh();
        }
      } else {
        toast('Failed to delete. Record might already be gone.', 'error');
      }
    } catch (e: any) {
      console.error("Salary delete operation failed:", e);
      toast(e.message || 'Error occurred during deletion', 'error');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleEdit = (idx: number) => {
    setEditIdx(idx);
    setEditRow({ 
        ...records[idx],
        salary: records[idx].gross_salary || records[idx].salary 
    });
    updateBalanceForWorker(records[idx].worker_id);
  };

  const handleSave = async () => {
    if (!editRow) return;
    setSaving(true);
    const grossVal = Number(editRow.salary);
    const deductionVal = Number(editRow.advance_deducted) || 0;
    try {
      await appState.updateSalaryRecordLocal(editRow.id, { 
        gross_salary: grossVal,
        salary: grossVal - deductionVal,
        advance_deducted: deductionVal,
      });
      setEditIdx(null);
      if (refresh) await refresh();
    } catch (e: any) {
      toast(e.message || 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    const grossVal = Number(addRow.salary);
    const deductionVal = Number(addRow.advance_deducted) || 0;
    try {
      if (!addRow.worker_id) throw new Error('Choose a worker.');
      if (!addRow.salary || grossVal < 0) throw new Error('Enter base salary.');
      
      await appState.addSalaryRecord({ 
        worker_id: addRow.worker_id,
        date,
        gross_salary: grossVal,
        salary: grossVal - deductionVal,
        advance_deducted: deductionVal,
      });
      
      setAddRow({ worker_id: '', salary: '', advance_deducted: '' });
      if (refresh) await refresh();
    } catch (e: any) {
      toast(e.message || 'Record failed', 'error');
    } finally {
      setAdding(false);
    }
  };

  const inputClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary h-10 dark:text-dark-text-primary transition-all";
  const controlButtonClasses = "w-full text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg px-3 py-2 text-text-secondary dark:text-dark-text-secondary hover:border-primary transition h-10 cursor-pointer";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-fade-in">
      <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <Card
          title={`Daily Payroll: ${date}`}
          className="shadow-2xl border-none"
          actions={<button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-dark-border rounded-full text-text-secondary text-2xl leading-none transition-colors">&times;</button>}
        >
          {loading && !isDeleting && (
            <div className="flex items-center justify-center gap-3 py-10">
              <Spinner className="w-6 h-6 text-primary" />
              <span className="font-bold text-primary uppercase tracking-widest text-xs">Syncing...</span>
            </div>
          )}
          
          <div className="mb-10 bg-gray-50/50 dark:bg-dark-content-area/20 p-6 rounded-3xl border border-border dark:border-dark-border">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-secondary mb-6 flex items-center gap-3">
                <span className="w-4 h-px bg-primary"></span>
                Record Payout & Recover Advances
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-[10px] font-black text-text-secondary uppercase mb-2 block ml-1">Worker</label>
                <select
                    className={controlButtonClasses}
                    value={addRow.worker_id}
                    onChange={e => setAddRow({...addRow, worker_id: e.target.value})}
                    disabled={adding}
                >
                    <option value="">Choose Labour...</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>{w.name} {w.designation ? `(${w.designation})` : ''}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-text-secondary uppercase mb-2 block ml-1">Base Salary (₹)</label>
                <input
                    type="number"
                    className={inputClasses}
                    placeholder="Monthly fixed"
                    value={addRow.salary}
                    onChange={e => setAddRow({...addRow, salary: e.target.value})}
                    disabled={adding}
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-text-secondary uppercase mb-2 block ml-1">Recovery (₹)</label>
                <input
                    type="number"
                    className={inputClasses}
                    placeholder="Deduction"
                    value={addRow.advance_deducted}
                    onChange={e => setAddRow({...addRow, advance_deducted: e.target.value})}
                    disabled={adding}
                />
              </div>
              <button 
                className="bg-primary text-white font-black uppercase tracking-widest py-2 px-6 rounded-xl hover:bg-primary-hover transition-all shadow-glow-primary h-10 disabled:opacity-50 flex items-center justify-center gap-2" 
                onClick={handleAdd} 
                disabled={adding || !addRow.worker_id}
              >
                  {adding ? <Spinner className="w-5 h-5" /> : 'Confirm Payout'}
              </button>
            </div>
            
            {addRow.worker_id && (
                <div className="mt-8 p-6 bg-white dark:bg-dark-card rounded-2xl border border-border dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm border-l-4 border-l-primary animate-fade-in">
                    <div className="flex gap-12">
                        <div>
                            <p className="text-[10px] uppercase font-black text-text-secondary tracking-widest mb-1">Unpaid Advance</p>
                            {isFetchingBalance ? <div className="h-6 w-24 bg-gray-200 rounded"></div> : (
                                <p className="text-2xl font-mono font-black text-negative">{formatCurrency(currentWorkerBalance)}</p>
                            )}
                        </div>
                        <div className="w-px h-12 bg-border dark:bg-dark-border hidden sm:block"></div>
                        <div>
                            <p className="text-[10px] uppercase font-black text-text-secondary tracking-widest mb-1">Projected Owed</p>
                            {isFetchingBalance ? <div className="h-6 w-24 bg-gray-200 rounded"></div> : (
                                <p className={`text-2xl font-mono font-black ${(currentWorkerBalance - (Number(addRow.advance_deducted) || 0)) > 0 ? 'text-warning' : 'text-positive'}`}>
                                  {formatCurrency(currentWorkerBalance - (Number(addRow.advance_deducted) || 0))}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setAdvanceModalWorker(workers.find(w => w.id === addRow.worker_id))} 
                          className="text-[11px] uppercase tracking-widest bg-gray-100 dark:bg-dark-border px-4 py-2 rounded-lg font-black hover:text-primary transition-colors"
                        >
                          New Advance
                        </button>
                        <button 
                          onClick={() => setHistoryModalWorker(workers.find(w => w.id === addRow.worker_id))} 
                          className="text-[11px] uppercase tracking-widest text-text-secondary hover:underline font-black transition-all"
                        >
                          View History
                        </button>
                    </div>
                </div>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border dark:border-dark-border shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] text-text-secondary dark:text-dark-text-secondary uppercase tracking-[0.2em] font-black bg-row-alt dark:bg-dark-row-alt sticky top-0 z-20">
                <tr>
                  <th className="p-5">Labour</th>
                  <th className="p-5 text-right">Base Salary</th>
                  <th className="p-5 text-right">Recovery</th>
                  <th className="p-5 text-right">Net Credit</th>
                  <th className="p-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-dark-border">
                {records.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-20 text-text-secondary opacity-40 italic font-medium">No payouts recorded for this date.</td>
                  </tr>
                ) : (
                  records.map((rec, idx) => (
                    <tr key={rec.id} className={`transition-all hover:bg-primary/[0.03] group ${isDeleting === rec.id ? 'opacity-50 grayscale' : ''}`}>
                      <td className="p-5">
                        <div className="font-bold text-text-primary dark:text-dark-text-primary">
                          {rec.workers?.name || 'Unknown Labour'}
                        </div>
                        <div className="text-[9px] text-text-secondary uppercase font-black tracking-widest opacity-50 mt-0.5">{rec.workers?.designation || 'Staff'}</div>
                      </td>
                      <td className="p-5 text-right">
                        {editIdx === idx ? (
                          <input type="number" className={inputClasses + ' w-32 ml-auto'} value={editRow.salary} onChange={e => setEditRow({...editRow, salary: e.target.value})} />
                        ) : (
                          <span className="font-mono font-bold">{formatCurrency(rec.gross_salary || rec.salary)}</span>
                        )}
                      </td>
                      <td className="p-5 text-right">
                        {editIdx === idx ? (
                          <input type="number" className={inputClasses + ' w-32 ml-auto'} value={editRow.advance_deducted} onChange={e => setEditRow({...editRow, advance_deducted: e.target.value})} />
                        ) : (
                          <span className="font-mono text-negative font-black">-{formatCurrency(rec.advance_deducted || 0)}</span>
                        )}
                      </td>
                      <td className="p-5 text-right">
                        <span className="font-mono font-black text-positive text-base">
                          {editIdx === idx ? (
                            formatCurrency(Number(editRow.salary) - (Number(editRow.advance_deducted) || 0))
                          ) : (
                            formatCurrency(rec.salary)
                          )}
                        </span>
                      </td>
                      <td className="p-5 text-center">
                        <div className="flex gap-2 justify-center">
                          {isDeleting === rec.id ? (
                            <Spinner className="w-5 h-5 text-negative" />
                          ) : editIdx === idx ? (
                            <>
                              <button className="text-[10px] font-black uppercase tracking-widest bg-primary text-white px-4 py-2 rounded-lg hover:shadow-glow-primary transition-all" onClick={handleSave} disabled={saving}>Save</button>
                              <button className="text-[10px] font-black uppercase tracking-widest bg-gray-200 dark:bg-dark-border px-4 py-2 rounded-lg transition-all" onClick={() => setEditIdx(null)}>Cancel</button>
                            </>
                          ) : (
                            <>
                              <button className="p-2 text-text-secondary hover:text-primary transition-colors" title="Edit Payout" onClick={() => handleEdit(idx)}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 9.5-9.5z"/></svg>
                              </button>
                              <button className="p-2 text-text-secondary hover:text-negative transition-colors" title="Delete Payout" onClick={() => handleDelete(rec.id, rec.workers?.name || 'Unknown')}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {advanceModalWorker && (
          <AddAdvanceModal
            isOpen={!!advanceModalWorker}
            onClose={() => { setAdvanceModalWorker(null); if (refresh) refresh(); }}
            workerId={advanceModalWorker.id}
            workerName={advanceModalWorker.name}
            onAdvanceAdded={refresh}
            addWorkerAdvance={appState.addWorkerAdvance}
          />
        )}
        {historyModalWorker && (
          <AdvanceHistoryModal
            isOpen={!!historyModalWorker}
            onClose={() => setHistoryModalWorker(null)}
            workerId={historyModalWorker.id}
            workerName={historyModalWorker.name}
            appState={appState}
          />
        )}
      </div>
    </div>
  );
};