import React, { useEffect, useState } from 'react';
import { AppStateHook, WorkerAdvance } from '../types';

interface AdvanceHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  workerId: string;
  workerName: string;
  appState: AppStateHook;
}

export const AdvanceHistoryModal: React.FC<AdvanceHistoryModalProps> = ({ isOpen, onClose, workerId, workerName, appState }) => {
  const [history, setHistory] = useState<WorkerAdvance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError(null);

    appState.getWorkerAdvances(workerId)
      .then((data) => {
        setHistory(data || []);
      })
      .catch((e) => {
        setError(e.message || 'Failed to load advance history.');
        console.error("Error fetching advance history:", e);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, workerId, appState]);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30 ${!isOpen ? 'hidden' : ''}`}>
      <div className="bg-white dark:bg-dark-content-area rounded-lg shadow-lg w-full max-w-lg p-6 border border-border dark:border-dark-border">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Advance History for {workerName}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-primary">Close</button>
        </div>
        {loading ? (
          <div className="py-10 text-center text-text-secondary">Loading history...</div>
        ) : error ? (
          <div className="text-red-500 py-4">{error}</div>
        ) : history.length === 0 ? (
          <div className="py-10 text-center text-text-secondary opacity-60">No advances found for this worker.</div>
        ) : (
          <div className="max-h-[400px] overflow-y-auto border rounded-lg">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-row-alt dark:bg-dark-row-alt">
                <tr>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-left">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-dark-border">
                {history.map((adv) => (
                  <tr key={adv.id} className="hover:bg-gray-50 dark:hover:bg-white/5">
                    <td className="p-3">{adv.date}</td>
                    <td className="p-3 text-right font-mono font-bold">₹{adv.amount}</td>
                    <td className="p-3 text-text-secondary">{adv.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};