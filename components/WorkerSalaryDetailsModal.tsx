import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, WorkerSalaryBreakdown, ProductionContribution, SalesContribution, AttendanceContribution } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { toast } from '../utils/toast';

interface WorkerSalaryDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  workerId: string;
  appState: AppStateHook;
}

export const WorkerSalaryDetailsModal: React.FC<WorkerSalaryDetailsModalProps> = ({ isOpen, onClose, workerId, appState }) => {
  const [loading, setLoading] = useState(true);
  const [salaryDetails, setSalaryDetails] = useState<WorkerSalaryBreakdown | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !workerId) return;

    setLoading(true);
    setError(null);
    appState.getWorkerSalaryDetails(workerId)
      .then((details) => {
        setSalaryDetails(details);
      })
      .catch((err) => {
        console.error("Failed to fetch worker salary details:", err);
        setError("Failed to load salary details.");
        toast("Failed to load worker salary details.", "error");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, workerId, appState]);

  if (!isOpen) return null;

  const SalaryStat: React.FC<{ label: string; value: number; highlight?: boolean; negativeIsRed?: boolean }> = ({ label, value, highlight = false, negativeIsRed = false }) => (
    <div className="flex justify-between items-center py-1.5">
      <span className={`text-sm ${highlight ? 'font-bold' : 'text-text-secondary dark:text-dark-text-secondary'}`}>{label}:</span>
      <span className={`font-mono font-bold ${highlight ? 'text-text-primary dark:text-dark-text-primary text-lg' : 'text-sm'} ${negativeIsRed && value < 0 ? 'text-negative dark:text-dark-negative' : value > 0 ? 'text-positive dark:text-dark-positive' : 'text-text-primary dark:text-dark-text-primary'}`}>
        {formatCurrency(value)}
      </span>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Full Earnings Breakdown — ${salaryDetails?.worker.name || 'Loading...'}`}
      size="6xl"
      footer={
        <button onClick={onClose} className="bg-primary text-white font-bold py-2.5 px-8 rounded-xl shadow-glow-primary transition-all hover:scale-105">Close View</button>
      }
    >
      {loading ? (
        <div className="py-24 text-center">
          <Spinner className="w-10 h-10 text-primary mx-auto mb-4" />
          <p className="text-text-secondary font-bold uppercase tracking-widest text-xs">Calculating detailed payroll...</p>
        </div>
      ) : error ? (
        <div className="py-24 text-center text-negative dark:text-dark-negative font-bold">{error}</div>
      ) : !salaryDetails ? (
        <div className="py-24 text-center text-text-secondary">No salary data found for this worker.</div>
      ) : (
        <div className="flex flex-col space-y-8">
          {/* Top Level Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 bg-gray-50 dark:bg-dark-content-area/50 rounded-2xl border border-border dark:border-dark-border shadow-sm flex flex-col justify-center">
              <h3 className="text-[10px] font-black text-text-secondary uppercase tracking-[0.2em] mb-2">Worker Identity</h3>
              <p className="text-xl font-black text-text-primary dark:text-dark-text-primary truncate">{salaryDetails.worker.name}</p>
              <div className="flex gap-2 mt-2">
                <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-black rounded uppercase tracking-tighter">{salaryDetails.worker.designation || 'Staff'}</span>
                <span className="px-2 py-0.5 bg-gray-200 dark:bg-dark-border text-text-secondary text-[10px] font-black rounded uppercase tracking-tighter">{salaryDetails.worker.workerId}</span>
              </div>
            </div>

            <div className="p-5 bg-gray-50 dark:bg-dark-content-area/50 rounded-2xl border border-border dark:border-dark-border shadow-sm flex flex-col justify-center">
              <h3 className="text-[10px] font-black text-text-secondary uppercase tracking-[0.2em] mb-2">Configuration</h3>
              <div className="space-y-1">
                <p className="text-sm font-bold text-text-primary dark:text-dark-text-primary">
                  Mode: <span className="text-primary">{salaryDetails.worker.salaryMode === 'REGULAR' ? 'Daily Wage' : 'Piece Rate'}</span>
                </p>
                <p className="text-xs text-text-secondary">
                  Rate: {salaryDetails.worker.salaryMode === 'REGULAR' ? `${formatCurrency(salaryDetails.worker.dailyWage)} / day` : `${formatCurrency(salaryDetails.worker.pieceRate)} / unit`}
                </p>
              </div>
            </div>

            <div className="p-5 bg-primary/5 dark:bg-dark-primary/10 rounded-2xl border-2 border-primary/20 dark:border-dark-primary/30 shadow-md flex flex-col justify-center relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              </div>
              <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Current Net Owed</h3>
              <p className={`text-3xl font-black font-mono tracking-tighter ${salaryDetails.netPayable < 0 ? 'text-negative' : 'text-positive'}`}>
                {formatCurrency(salaryDetails.netPayable)}
              </p>
              <p className="text-[9px] text-text-secondary mt-1 font-bold uppercase">Incl. Advance Recovery</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            <div className="lg:col-span-2 space-y-8">
              {salaryDetails.worker.salaryMode === 'REGULAR' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center gap-2">
                       <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                       Attendance Log
                    </h3>
                    <span className="text-sm font-black font-mono text-blue-600">{formatCurrency(salaryDetails.totalAttendanceEarnings)}</span>
                  </div>
                  {salaryDetails.attendanceContributions.length === 0 ? (
                    <div className="p-8 text-center bg-gray-50 dark:bg-dark-content-area/30 rounded-2xl border border-dashed border-border dark:border-dark-border italic text-text-secondary text-xs">No presence recorded since last payout.</div>
                  ) : (
                    <div className="rounded-2xl border border-border dark:border-dark-border overflow-hidden shadow-sm">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-row-alt dark:bg-dark-row-alt text-[10px] font-black text-text-secondary uppercase">
                          <tr>
                            <th className="p-4">Date</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Days</th>
                            <th className="p-4 text-right">Credit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                          {salaryDetails.attendanceContributions.map((contrib, idx) => (
                            <tr key={idx} className="hover:bg-primary/5 transition-colors">
                              <td className="p-4 font-medium">{formatDate(contrib.date)}</td>
                              <td className="p-4 text-xs font-bold opacity-70">{contrib.status}</td>
                              <td className="p-4 text-right font-mono">{formatNumber(contrib.daysCounted, 1)}</td>
                              <td className="p-4 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(contrib.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {salaryDetails.productionContributions.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center gap-2">
                       <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                       Production Credits
                    </h3>
                    <span className="text-sm font-black font-mono text-orange-600">{formatCurrency(salaryDetails.totalProductionSalary)}</span>
                  </div>
                  <div className="rounded-2xl border border-border dark:border-dark-border overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-row-alt dark:bg-dark-row-alt text-[10px] font-black text-text-secondary uppercase">
                        <tr>
                          <th className="p-4">Date</th>
                          <th className="p-4">Batch</th>
                          <th className="p-4 text-right">Qty</th>
                          <th className="p-4 text-right">Split Earned</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                        {salaryDetails.productionContributions.map((contrib, idx) => (
                          <tr key={idx} className="hover:bg-primary/5 transition-colors">
                            <td className="p-4 font-medium">{formatDate(contrib.date)}</td>
                            <td className="p-4 text-[10px] font-mono opacity-60">#{contrib.batchId}</td>
                            <td className="p-4 text-right font-mono">{formatNumber(contrib.bricksProduced, 0)}</td>
                            <td className="p-4 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(contrib.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {salaryDetails.salesContributions.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center gap-2">
                       <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                       Delivery / Sales Incentives
                    </h3>
                    <span className="text-sm font-black font-mono text-emerald-600">{formatCurrency(salaryDetails.totalSalesSalary)}</span>
                  </div>
                  <div className="rounded-2xl border border-border dark:border-dark-border overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-row-alt dark:bg-dark-row-alt text-[10px] font-black text-text-secondary uppercase">
                        <tr>
                          <th className="p-4">Date</th>
                          <th className="p-4">Role</th>
                          <th className="p-4 text-right">Bricks</th>
                          <th className="p-4 text-right">Earned</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                        {salaryDetails.salesContributions.map((contrib, idx) => (
                          <tr key={idx} className="hover:bg-primary/5 transition-colors">
                            <td className="p-4 font-medium">{formatDate(contrib.date)}</td>
                            <td className="p-4">
                                <div className="text-xs font-bold opacity-80">{contrib.workType}</div>
                                <div className="text-[9px] font-mono opacity-50 uppercase tracking-tighter">Ref: {contrib.saleRef}</div>
                            </td>
                            <td className="p-4 text-right font-mono">{formatNumber(contrib.bricksInSale, 0)}</td>
                            <td className="p-4 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatCurrency(contrib.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-8">
              <div className="p-6 bg-primary/5 dark:bg-dark-primary/5 rounded-3xl border border-primary/10 dark:border-dark-primary/20 shadow-inner">
                <h3 className="text-xs font-black text-primary uppercase tracking-[0.2em] mb-4">Earnings Aggregation</h3>
                <div className="space-y-1">
                   <SalaryStat label="Attendance Earning" value={salaryDetails.totalAttendanceEarnings} />
                   <SalaryStat label="Production Bonus" value={salaryDetails.totalProductionSalary} />
                   <SalaryStat label="Delivery Incentive" value={salaryDetails.totalSalesSalary} />
                   <div className="h-px bg-primary/20 my-4" />
                   <SalaryStat label="Lump Sum Gross Earned" value={salaryDetails.totalPotentialGrossEarnings} highlight={true} />
                </div>
              </div>

              <div className="p-6 bg-red-50 dark:bg-dark-negative/5 rounded-3xl border border-red-100 dark:border-dark-negative/20">
                <h3 className="text-xs font-black text-negative uppercase tracking-[0.2em] mb-4">Liability / Advance</h3>
                <div className="space-y-3">
                   <div className="flex justify-between items-center">
                     <span className="text-sm font-bold text-text-secondary">Unpaid Advance Bal.</span>
                     <span className="text-lg font-black font-mono text-negative">{formatCurrency(salaryDetails.advanceBalance)}</span>
                   </div>
                   <p className="text-[10px] leading-relaxed text-text-secondary dark:text-dark-text-secondary opacity-70">
                     Advances are deducted from total gross earnings during the final payout process.
                   </p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-black text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center gap-2">
                   <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                   Payout History
                </h3>
                {salaryDetails.salaryPaymentHistory.length === 0 ? (
                  <p className="text-center p-8 bg-gray-50 dark:bg-dark-content-area/30 rounded-2xl border border-dashed border-border text-text-secondary text-xs italic">No prior payments found.</p>
                ) : (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                    {salaryDetails.salaryPaymentHistory.map((payment, idx) => (
                      <div key={idx} className="p-3 bg-white dark:bg-dark-card border border-border dark:border-dark-border rounded-xl flex justify-between items-center group hover:border-primary/30 transition-all">
                        <div>
                          <p className="text-xs font-bold text-text-primary dark:text-dark-text-primary">{formatDate(payment.date)}</p>
                          <p className="text-[9px] font-black text-text-secondary uppercase tracking-widest mt-0.5">Deducted: {formatCurrency(payment.advance_deducted)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black font-mono text-positive group-hover:scale-105 transition-transform">{formatCurrency(payment.salary)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};