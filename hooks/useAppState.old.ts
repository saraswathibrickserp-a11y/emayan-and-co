import { useState, useEffect, useCallback, useRef } from 'react';
import { 
    AppState, Material, Purchase, ProductionRun, Sale, Expense, 
    MaterialLedgers, AppStateHook, Vendor, Payment, PaymentStatus, 
    UndoableAction, VendorPayment, Worker, WorkerGroup, AttendanceRecord, 
    AttendanceStatus, Recipe, CompanyProfile, PurchasePayment, 
    InvoiceDetails, Invoice, SalaryRecord, SalaryMode, WorkerStatus, WorkerAdvance,
    AssignedWorker, LabourType, WorkerSalaryBreakdown, ProductionContribution, SalesContribution, AttendanceContribution, ActivityLogEntry, AttendanceSource, Vehicle
  } from '../types';
  import { 
    INITIAL_APP_STATE, INITIAL_RECIPE, INITIAL_COMPANY_PROFILE 
  } from '../constants';
  import { fullSeedAppState } from '../data/seed';
  import { toast } from '../utils/toast';
  import { StorageManager } from '../utils/storageManager';
  
  const LOCAL_STORAGE_KEY = 'flyash_erp_state_v1';
  const storageManager = new StorageManager({ 
      key: LOCAL_STORAGE_KEY, 
      version: 'v1',
      debug: true // Enable debug logging for troubleshooting
  });

  // Helper to generate unique IDs
  const generateId = (): string => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  export const useAppState = (): AppStateHook => {
      // Use Seed Data by default for immediate hydration if no cache exists
      const getInitialState = (): AppState => {
          try {
              const saved = storageManager.load();
              if (saved) {
                  console.log('[useAppState] Loaded state from localStorage:', saved);
                  return saved;
              }
              console.log('[useAppState] No saved state, using seed data');
              return fullSeedAppState;
          } catch (e) {
              console.error('[useAppState] Error loading state:', e);
              return fullSeedAppState;
          }
      };

      const [state, setState] = useState<AppState>(getInitialState);
      const materialNameToId = useRef<Record<string, number>>({});
      const activeRecipeId = useRef<number | null>(null);
  
      // Persist state changes to local storage for instant hydration on next refresh
      useEffect(() => {
          const saved = storageManager.save(state);
          if (saved) {
              console.log('[useAppState] State saved to localStorage successfully');
          } else {
              console.error('[useAppState] Failed to save state to localStorage');
              toast('Warning: Failed to save data to browser storage', 'warning');
          }
      }, [state]);
  
      const logActivity = useCallback((type: ActivityLogEntry['type'], description: string, details: any = {}) => {
          setState(prev => ({
              ...prev,
              activityLog: [
                  { id: generateId(), type, description, details, timestamp: new Date().toISOString() },
                  ...(prev.activityLog || []).slice(0, 99)
              ]
          }));
      }, []);
  
      const addWorkerGroup = useCallback(async (g: Omit<WorkerGroup, 'id' | 'createdAt'>) => {
          try {
              const newGroup: WorkerGroup = {
                  ...g,
                  id: generateId(),
                  createdAt: new Date().toISOString()
              };
              setState(prev => ({
                  ...prev,
                  workerGroups: [...prev.workerGroups, newGroup]
              }));
              toast('Worker group created!', 'success');
          } catch (error: any) {
              toast(error?.message || 'Failed to create worker group', 'error');
          }
      }, []);
  
      const updateWorkerGroup = useCallback(async (g: WorkerGroup) => {
          try {
              setState(prev => ({
                  ...prev,
                  workerGroups: prev.workerGroups.map(wg => wg.id === g.id ? g : wg)
              }));
              toast('Worker group updated!', 'success');
          } catch (error: any) {
              toast(error?.message || 'Failed to update worker group', 'error');
          }
      }, []);
  
      const deleteWorkerGroups = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  workerGroups: prev.workerGroups.filter(wg => !ids.includes(wg.id))
              }));
              toast('Worker group(s) deleted.', 'success');
          } catch (error: any) {
              toast('Failed to delete worker group', 'error');
          }
      }, []);
  
      const assignWorkersToGroup = useCallback(async (groupId: string, workerIds: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  workers: prev.workers.map(w => {
                      if (workerIds.includes(w.id)) {
                          return { ...w, groupId };
                      }
                      if (w.groupId === groupId && !workerIds.includes(w.id)) {
                          return { ...w, groupId: undefined };
                      }
                      return w;
                  })
              }));
          } catch (error: any) {
              toast('Failed to assign workers', 'error');
          }
      }, []);
  
      const addWorker = useCallback(async (w: Omit<Worker, 'id' | 'workerId' | 'createdAt'>) => {
          try {
              const workerId = `W-${Date.now().toString().slice(-4)}`;
              const newWorker: Worker = {
                  ...w,
                  id: generateId(),
                  workerId,
                  createdAt: new Date().toISOString()
              };
              setState(prev => ({
                  ...prev,
                  workers: [...prev.workers, newWorker]
              }));
              toast('Worker added!', 'success');
              return 'OK';
          } catch (error: any) {
              toast(error?.message || 'Failed to add worker', 'error');
              return '';
          }
      }, []);
  
      const updateWorker = useCallback(async (w: Worker) => {
          try {
              setState(prev => ({
                  ...prev,
                  workers: prev.workers.map(worker => worker.id === w.id ? w : worker)
              }));
              toast('Worker updated.', 'success');
          } catch (error: any) {
              toast(error?.message || 'Failed to update worker', 'error');
          }
      }, []);
  
      const deleteWorkers = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  workers: prev.workers.filter(w => !ids.includes(w.id))
              }));
              toast('Worker(s) removed.', 'success');
          } catch (error: any) {
              toast('Failed to delete workers', 'error');
          }
      }, []);
  
      const addWorkerAdvance = useCallback(async (advance: Omit<WorkerAdvance, 'id'>) => {
          try {
              const newAdvance: WorkerAdvance = {
                  ...advance,
                  id: generateId()
              };
              setState(prev => ({
                  ...prev,
                  workerAdvances: [...prev.workerAdvances, newAdvance]
              }));
              toast('Advance recorded!', 'success');
          } catch (error: any) {
              toast('Failed to record advance', 'error');
          }
      }, []);
  
      const getWorkerAdvances = useCallback(async (workerId: string): Promise<WorkerAdvance[]> => {
          return state.workerAdvances.filter(wa => wa.workerId === workerId).sort((a, b) => 
              new Date(b.date).getTime() - new Date(a.date).getTime()
          );
      }, [state.workerAdvances]);
  
      const getWorkerAdvanceBalance = useCallback(async (workerId: string): Promise<number> => {
          const worker = state.workers.find(w => w.id === workerId);
          const opening = worker?.openingAdvance || 0;
          const advances = state.workerAdvances.filter(wa => wa.workerId === workerId);
          const totalAdvances = advances.reduce((sum, a) => sum + a.amount, 0);
          const salaries = state.salaryRecords.filter(sr => sr.worker_id === workerId);
          const totalRecovered = salaries.reduce((sum, s) => sum + (s.advance_deducted || 0), 0);
          return opening + totalAdvances - totalRecovered;
      }, [state.workers, state.workerAdvances, state.salaryRecords]);
  
      const getSalaryRecordsForWorker = useCallback(async (workerId: string): Promise<SalaryRecord[]> => {
          return state.salaryRecords
              .filter(sr => sr.worker_id === workerId)
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      }, [state.salaryRecords]);
  
      const getWorkerSalaryDetails = useCallback(async (workerId: string): Promise<WorkerSalaryBreakdown | null> => {
          const worker = state.workers.find((w) => w.id === workerId);
          if (!worker) return null;
          
          const attData = state.attendanceRecords.filter(a => a.workerId === workerId);
          const prodData = state.productionRuns;
          const saleData = state.sales;
  
          let totalAttendanceEarnings = 0;
          const attendanceContributions: AttendanceContribution[] = attData.map(record => {
              const isPresent = (record.status === 'Present' || record.status === 'Load' || record.status === 'Production' || record.status === 'Loading' || record.status === 'Unloading' || record.status === 'Loading & Unloading' || record.status === 'Crane');
              let days = isPresent ? 1 : record.status === 'Half Day' ? 0.5 : 0;
              const wage = (worker.salaryMode === 'REGULAR') ? (worker.dailyWage || 0) : 0;
              const earn = days * wage;
              if (worker.salaryMode === 'REGULAR') totalAttendanceEarnings += earn;
              return { date: record.date, status: record.status, daysCounted: days, dailyWage: wage, amount: earn, notes: record.notes };
          });
  
          let totalProductionSalary = 0;
          const productionContributions: ProductionContribution[] = prodData.filter(run => 
              (run.assignedWorkers || []).some((aw: any) => aw.worker_id === workerId)
          ).map(run => {
              let amount = 0;
              if (worker.salaryMode === 'PIECE_RATE') {
                  const totalBatchWorkers = (run.assignedWorkers || []).length;
                  amount = totalBatchWorkers > 0 ? (run.bricksProduced * (worker.pieceRate || 0)) / totalBatchWorkers : 0;
              } else {
                  amount = 0; 
              }
              totalProductionSalary += amount;
              return { date: run.date, batchId: run.id.slice(0, 8), bricksProduced: run.bricksProduced, ratePerUnit: worker.pieceRate || 0, unitType: 'Brick', amount };
          });
  
          let totalSalesSalary = 0;
          const salesContributions: SalesContribution[] = saleData.filter(sale => 
              sale.labourType !== 'Nil' && (
                (sale.assignedWorkers || []).some((aw: any) => aw.worker_id === workerId) ||
                sale.driverId === workerId
              )
          ).map(sale => {
              const totalWorkers = (sale.assignedWorkers || []).length + (sale.driverId ? 1 : 0);
              const amount = totalWorkers > 0 ? ((sale.bricksSold || 0) * (sale.pieceRate || 0)) / totalWorkers : 0;
              totalSalesSalary += amount;
              return { 
                date: sale.date, 
                saleRef: sale.billNo, 
                workType: sale.labourType as LabourType,
                bricksInSale: sale.bricksSold, 
                ratePerBrick: sale.pieceRate, 
                amount 
              };
          });
  
          const totalPotentialGrossEarnings = totalAttendanceEarnings + totalProductionSalary + totalSalesSalary;
          const salaryHistory = state.salaryRecords.filter(s => s.worker_id === workerId);
          const totalGrossAlreadyPaid = salaryHistory.reduce((sum, rec) => sum + rec.gross_salary, 0);
          const currentUnpaidGrossEarnings = Math.max(0, totalPotentialGrossEarnings - totalGrossAlreadyPaid);
          const advanceBalance = await getWorkerAdvanceBalance(workerId);
  
          return {
              worker, group: null, totalAttendanceEarnings, attendanceContributions, totalProductionSalary, productionContributions,
              totalSalesSalary, salesContributions, totalPotentialGrossEarnings, currentUnpaidGrossEarnings, advanceBalance,
              netPayable: currentUnpaidGrossEarnings - advanceBalance, lastPaymentDate: salaryHistory[0]?.date || null, salaryPaymentHistory: salaryHistory
          };
      }, [state.workers, state.attendanceRecords, state.productionRuns, state.sales, state.salaryRecords, getWorkerAdvanceBalance]);
  
      const addSalaryRecord = useCallback(async (record: Omit<SalaryRecord, 'id' | 'workers'>) => {
          try {
              const newRecord: SalaryRecord = {
                  ...record,
                  id: generateId()
              };
              setState(prev => ({
                  ...prev,
                  salaryRecords: [...prev.salaryRecords, newRecord]
              }));
              toast('Payout recorded!', 'success');
          } catch (error: any) {
              toast('Failed to record payout', 'error');
          }
      }, []);
  
      const getSalaryRecordsByDate = useCallback(async (date: string): Promise<SalaryRecord[]> => {
          return state.salaryRecords.filter(sr => sr.date === date);
      }, [state.salaryRecords]);
  
      const updateSalaryRecordLocal = useCallback(async (id: string, updates: Partial<SalaryRecord>) => {
          try {
              setState(prev => ({
                  ...prev,
                  salaryRecords: prev.salaryRecords.map(sr => 
                      sr.id === id ? { ...sr, ...updates } : sr
                  )
              }));
          } catch (error: any) {
              toast('Failed to update salary record', 'error');
          }
      }, []);
  
      const deleteSalaryRecordLocal = useCallback(async (id: string) => {
          try {
              setState(prev => ({
                  ...prev,
                  salaryRecords: prev.salaryRecords.filter(sr => sr.id !== id)
              }));
              return true;
          } catch (error: any) {
              toast('Failed to delete salary record', 'error');
              return false;
          }
      }, []);
  
      const upsertAttendanceRecord = useCallback(async (r: Partial<AttendanceRecord> & { date: string; workerId: string; source: AttendanceSource; }) => {
          try {
              setState(prev => {
                  const existing = prev.attendanceRecords.find(ar => ar.date === r.date && ar.workerId === r.workerId);
                  if (existing) {
                      return {
                          ...prev,
                          attendanceRecords: prev.attendanceRecords.map(ar => 
                              ar.id === existing.id ? { ...existing, ...r, id: existing.id } : ar
                          )
                      };
                  } else {
                      return {
                          ...prev,
                          attendanceRecords: [
                              ...prev.attendanceRecords,
                              { id: generateId(), ...r, status: r.status || 'Present' } as AttendanceRecord
                          ]
                      };
                  }
              });
          } catch (error: any) {
              toast(error?.message || 'Failed to update attendance', 'error');
          }
      }, []);
  
      const deleteAttendanceRecords = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  attendanceRecords: prev.attendanceRecords.filter(ar => !ids.includes(ar.id))
              }));
          } catch (error: any) {
              toast('Failed to delete attendance records', 'error');
          }
      }, []);
  
      const addPurchase = useCallback(async (p: Omit<Purchase, 'id' | 'payments' | 'paymentStatus'>) => {
          try {
              const newPurchase: Purchase = {
                  ...p,
                  id: generateId(),
                  payments: [],
                  paymentStatus: 'Unpaid'
              };
              console.log('[useAppState] Adding purchase:', newPurchase);
              setState(prev => ({
                  ...prev,
                  purchases: [...prev.purchases, newPurchase]
              }));
              toast('Purchase added successfully!', 'success');
              console.log('[useAppState] Purchase added successfully');
              return true;
          } catch (error: any) {
              console.error('[useAppState] Error adding purchase:', error);
              toast(error?.message || 'Failed to add purchase', 'error');
              return false;
          }
      }, []);
  
      const updatePurchase = useCallback(async (p: Purchase) => {
          try {
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.map(pur => pur.id === p.id ? p : pur)
              }));
              return true;
          } catch (error: any) {
              toast(error?.message || 'Failed to update purchase', 'error');
              return false;
          }
      }, []);
  
      const deletePurchases = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.filter(p => !ids.includes(p.id))
              }));
          } catch (error: any) {
              toast('Failed to delete purchases', 'error');
          }
      }, []);
  
      const addProductionRun = useCallback(async (run: Omit<ProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>, materialLedgers: MaterialLedgers) => {
          try {
              let totalMaterialCost = 0;
              state.materials.forEach(mat => {
                  totalMaterialCost += (run.recipeUsed[mat] || 0) * run.bricksProduced * (materialLedgers[mat]?.avgCost || 0);
              });
              const newRun: ProductionRun = {
                  ...run,
                  id: generateId(),
                  totalMaterialCost,
                  materialConsumption: {}
              };
              setState(prev => {
                  const updated = {
                      ...prev,
                      productionRuns: [...prev.productionRuns, newRun]
                  };
                  // Update attendance records for assigned workers
                  if (run.assignedWorkers && run.assignedWorkers.length > 0) {
                      const atts = run.assignedWorkers.map(aw => ({
                          id: generateId(),
                          workerId: aw.worker_id,
                          date: run.date,
                          status: 'Present' as AttendanceStatus,
                          otHours: 0,
                          notes: '',
                          source: 'Production' as AttendanceSource,
                          sourceRefId: newRun.id
                      }));
                      updated.attendanceRecords = [
                          ...prev.attendanceRecords,
                          ...atts
                      ];
                  }
                  return updated;
              });
          } catch (error: any) {
              toast('Failed to add production run', 'error');
          }
      }, [state.materials]);
  
      const updateProductionRun = useCallback(async (run: Pick<ProductionRun, 'id' | 'date' | 'bricksProduced' | 'recipeUsed'>, materialLedgers: MaterialLedgers, assignedWorkers?: AssignedWorker[]) => {
          try {
              let totalMaterialCost = 0;
              state.materials.forEach(mat => {
                  totalMaterialCost += (run.recipeUsed[mat] || 0) * run.bricksProduced * (materialLedgers[mat]?.avgCost || 0);
              });
              setState(prev => {
                  const updated = {
                      ...prev,
                      productionRuns: prev.productionRuns.map(pr => 
                          pr.id === run.id 
                              ? { ...pr, date: run.date, bricksProduced: run.bricksProduced, recipeUsed: run.recipeUsed, totalMaterialCost, assignedWorkers: assignedWorkers || pr.assignedWorkers }
                              : pr
                      )
                  };
                  // Update attendance records
                  if (assignedWorkers && assignedWorkers.length > 0) {
                      const newAtts = assignedWorkers.map(aw => ({
                          id: generateId(),
                          workerId: aw.worker_id,
                          date: run.date,
                          status: 'Present' as AttendanceStatus,
                          otHours: 0,
                          notes: '',
                          source: 'Production' as AttendanceSource,
                          sourceRefId: run.id
                      }));
                      updated.attendanceRecords = [
                          ...prev.attendanceRecords.filter(ar => ar.sourceRefId !== run.id),
                          ...newAtts
                      ];
                  }
                  return updated;
              });
          } catch (error: any) {
              toast('Failed to update production run', 'error');
          }
      }, [state.materials]);
  
      const deleteProductionRuns = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  productionRuns: prev.productionRuns.filter(pr => !ids.includes(pr.id))
              }));
          } catch (error: any) {
              toast('Failed to delete production runs', 'error');
          }
      }, []);
  
      const addSale = useCallback(async (s: Omit<Sale, 'id' | 'paymentStatus' | 'payments' | 'cogs'> & { labourType?: LabourType; pieceRate?: number; assignedWorkers?: AssignedWorker[]; vehicleId?: string; driverId?: string; previousBalance?: number; }) => {
          try {
              const newSale: Sale = {
                  id: generateId(),
                  date: s.date,
                  particulars: s.particulars,
                  billNo: s.billNo,
                  bricksSold: s.bricksSold,
                  pricePerBrick: s.pricePerBrick,
                  amount: s.amount,
                  previousBalance: s.previousBalance || 0,
                  paymentStatus: 'Unpaid',
                  payments: [],
                  labourType: s.labourType || 'Nil',
                  pieceRate: s.pieceRate || 0,
                  assignedWorkers: s.assignedWorkers || [],
                  vehicleId: s.vehicleId,
                  driverId: s.driverId,
                  invoice: s.invoice
              };
              console.log('[useAppState] Adding sale:', newSale);
              
              setState(prev => {
                  const updated = {
                      ...prev,
                      sales: [...prev.sales, newSale]
                  };
                  
                  // Update attendance records for assigned workers and driver
                  const attRecords: AttendanceRecord[] = [];
                  if (s.assignedWorkers && s.assignedWorkers.length > 0) {
                      s.assignedWorkers.forEach(aw => {
                          attRecords.push({
                              id: generateId(),
                              workerId: aw.worker_id,
                              date: s.date,
                              status: 'Present',
                              otHours: 0,
                              notes: '',
                              source: 'Sales',
                              sourceRefId: newSale.id
                          });
                      });
                  }
                  
                  if (s.driverId) {
                      attRecords.push({
                          id: generateId(),
                          workerId: s.driverId,
                          date: s.date,
                          status: 'Present',
                          otHours: 0,
                          notes: '',
                          source: 'Sales',
                          sourceRefId: newSale.id
                      });
                  }
                  
                  if (attRecords.length > 0) {
                      updated.attendanceRecords = [
                          ...prev.attendanceRecords,
                          ...attRecords
                      ];
                  }
                  
                  return updated;
              });
              toast('Sale added successfully!', 'success');
              console.log('[useAppState] Sale added successfully');
          } catch (error: any) {
              console.error('[useAppState] Error adding sale:', error);
              toast('Failed to add sale', 'error');
          }
      }, []);
  
      const updateSale = useCallback(async (s: Sale) => {
          try {
              setState(prev => {
                  const updated = {
                      ...prev,
                      sales: prev.sales.map(sale => sale.id === s.id ? s : sale)
                  };
                  
                  // Update attendance records
                  const attRecords: AttendanceRecord[] = [];
                  if (s.assignedWorkers && s.assignedWorkers.length > 0) {
                      s.assignedWorkers.forEach(aw => {
                          attRecords.push({
                              id: generateId(),
                              workerId: aw.worker_id,
                              date: s.date,
                              status: 'Present',
                              otHours: 0,
                              notes: '',
                              source: 'Sales',
                              sourceRefId: s.id
                          });
                      });
                  }
                  
                  if (s.driverId) {
                      attRecords.push({
                          id: generateId(),
                          workerId: s.driverId,
                          date: s.date,
                          status: 'Present',
                          otHours: 0,
                          notes: '',
                          source: 'Sales',
                          sourceRefId: s.id
                      });
                  }
                  
                  // Replace attendance records for this sale
                  updated.attendanceRecords = [
                      ...prev.attendanceRecords.filter(ar => ar.sourceRefId !== s.id),
                      ...attRecords
                  ];
                  
                  return updated;
              });
          } catch (error: any) {
              toast('Failed to update sale', 'error');
          }
      }, []);
  
      const deleteSales = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  sales: prev.sales.filter(s => !ids.includes(s.id))
              }));
          } catch (error: any) {
              toast('Failed to delete sales', 'error');
          }
      }, []);
  
      const addExpense = useCallback(async (e: Omit<Expense, 'id'>) => {
          try {
              const newExpense: Expense = {
                  ...e,
                  id: generateId()
              };
              setState(prev => ({
                  ...prev,
                  expenses: [...prev.expenses, newExpense]
              }));
          } catch (error: any) {
              toast('Failed to add expense', 'error');
          }
      }, []);
  
      const updateExpense = useCallback(async (e: Expense) => {
          try {
              setState(prev => ({
                  ...prev,
                  expenses: prev.expenses.map(exp => exp.id === e.id ? e : exp)
              }));
          } catch (error: any) {
              toast('Failed to update expense', 'error');
          }
      }, []);
  
      const deleteExpenses = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  expenses: prev.expenses.filter(e => !ids.includes(e.id))
              }));
          } catch (error: any) {
              toast('Failed to delete expenses', 'error');
          }
      }, []);
  
      // RULE 1: Vendors are now GLOBAL (managed in General tab)
      // Removed: addVendor, updateVendor, deleteVendors
      // Use useGlobalVendors() hook instead for vendor management
      // Components should import: const vendors = useGlobalVendors();
      const addVendor = useCallback(async (v: Omit<Vendor, 'id'>) => {
          toast('⚠️ Vendors are managed globally in General (All) tab', 'info');
      }, []);
  
      const updateVendor = useCallback(async (v: Vendor) => {
          toast('⚠️ Vendors are managed globally in General (All) tab', 'info');
      }, []);
  
      const deleteVendors = useCallback(async (ids: string[]) => {
          toast('⚠️ Vendors are managed globally in General (All) tab', 'info');
      }, []);
  
      const addPaymentToPurchase = useCallback(async (pId: string, pay: Omit<PurchasePayment, 'id' | 'purchaseId'>) => {
          try {
              const newPayment: PurchasePayment = {
                  ...pay,
                  id: generateId(),
                  purchaseId: pId
              };
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.map(p => 
                      p.id === pId 
                          ? { ...p, payments: [...(p.payments || []), newPayment] }
                          : p
                  )
              }));
              // Update payment status
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.map(p => {
                      if (p.id === pId) {
                          const totalPaid = (p.payments || []).reduce((sum, pm) => sum + pm.amount, 0);
                          let status: PaymentStatus = 'Unpaid';
                          if (totalPaid >= p.amount - 0.01) status = 'Paid';
                          else if (totalPaid > 0) status = 'Partially Paid';
                          return { ...p, paymentStatus: status };
                      }
                      return p;
                  })
              }));
              return true;
          } catch (error: any) {
              toast('Failed to add payment', 'error');
              return false;
          }
      }, []);
  
      const deletePaymentFromPurchase = useCallback(async (pId: string, id: string) => {
          try {
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.map(p => 
                      p.id === pId 
                          ? { ...p, payments: (p.payments || []).filter(pm => pm.id !== id) }
                          : p
                  )
              }));
              // Update payment status
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.map(p => {
                      if (p.id === pId) {
                          const totalPaid = (p.payments || []).reduce((sum, pm) => sum + pm.amount, 0);
                          let status: PaymentStatus = 'Unpaid';
                          if (totalPaid >= p.amount - 0.01) status = 'Paid';
                          else if (totalPaid > 0) status = 'Partially Paid';
                          return { ...p, paymentStatus: status };
                      }
                      return p;
                  })
              }));
              return true;
          } catch (error: any) {
              toast('Failed to delete payment', 'error');
              return false;
          }
      }, []);
  
      const addPaymentToSale = useCallback(async (sId: string, pay: Omit<Payment, 'id'>) => {
          try {
              const newPayment: Payment = {
                  ...pay,
                  id: generateId()
              };
              setState(prev => ({
                  ...prev,
                  sales: prev.sales.map(s => 
                      s.id === sId 
                          ? { ...s, payments: [...(s.payments || []), newPayment] }
                          : s
                  )
              }));
              // Update payment status
              setState(prev => ({
                  ...prev,
                  sales: prev.sales.map(s => {
                      if (s.id === sId) {
                          const totalPaid = (s.payments || []).reduce((sum, p) => sum + p.amount, 0);
                          let status: PaymentStatus = 'Unpaid';
                          if (totalPaid >= s.amount - 0.01) status = 'Paid';
                          else if (totalPaid > 0) status = 'Partially Paid';
                          return { ...s, paymentStatus: status };
                      }
                      return s;
                  })
              }));
          } catch (error: any) {
              toast('Failed to add payment', 'error');
          }
      }, []);
  
      const deletePaymentFromSale = useCallback(async (sId: string, id: string) => {
          try {
              setState(prev => ({
                  ...prev,
                  sales: prev.sales.map(s => 
                      s.id === sId 
                          ? { ...s, payments: (s.payments || []).filter(p => p.id !== id) }
                          : s
                  )
              }));
              // Update payment status
              setState(prev => ({
                  ...prev,
                  sales: prev.sales.map(s => {
                      if (s.id === sId) {
                          const totalPaid = (s.payments || []).reduce((sum, p) => sum + p.amount, 0);
                          let status: PaymentStatus = 'Unpaid';
                          if (totalPaid >= s.amount - 0.01) status = 'Paid';
                          else if (totalPaid > 0) status = 'Partially Paid';
                          return { ...s, paymentStatus: status };
                      }
                      return s;
                  })
              }));
          } catch (error: any) {
              toast('Failed to delete payment', 'error');
          }
      }, []);
  
      const addVehicle = useCallback(async (v: Omit<Vehicle, 'id'>) => {
          try {
              const newVehicle: Vehicle = {
                  ...v,
                  id: generateId()
              };
              setState(prev => ({
                  ...prev,
                  vehicles: [...prev.vehicles, newVehicle]
              }));
          } catch (error: any) {
              toast('Failed to add vehicle', 'error');
          }
      }, []);
  
      const updateVehicle = useCallback(async (v: Vehicle) => {
          try {
              setState(prev => ({
                  ...prev,
                  vehicles: prev.vehicles.map(vehicle => vehicle.id === v.id ? v : vehicle)
              }));
          } catch (error: any) {
              toast('Failed to update vehicle', 'error');
          }
      }, []);
  
      const deleteVehicles = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  vehicles: prev.vehicles.filter(v => !ids.includes(v.id))
              }));
          } catch (error: any) {
              toast('Failed to delete vehicles', 'error');
          }
      }, []);
  
      const addVendorPayment = useCallback(async (p: Omit<VendorPayment, 'id'>) => {
          try {
              const newPayment: VendorPayment = {
                  ...p,
                  id: generateId()
              };
              setState(prev => ({
                  ...prev,
                  vendorPayments: [...prev.vendorPayments, newPayment]
              }));
          } catch (error: any) {
              toast('Failed to add vendor payment', 'error');
          }
      }, []);
  
      const deleteVendorPayments = useCallback(async (ids: string[]) => {
          try {
              setState(prev => ({
                  ...prev,
                  vendorPayments: prev.vendorPayments.filter(vp => !ids.includes(vp.id))
              }));
          } catch (error: any) {
              toast('Failed to delete vendor payments', 'error');
          }
      }, []);
  
      const updateRecipe = useCallback(async (material: Material, value: number) => {
          try {
              setState(prev => ({
                  ...prev,
                  recipe: { ...prev.recipe, [material]: value }
              }));
          } catch (error: any) {
              toast('Failed to update recipe', 'error');
          }
      }, []);
  
      const updateOpeningStock = useCallback(async (material: Material, quantity: number, price: number) => {
          try {
              setState(prev => ({
                  ...prev,
                  openingStock: {
                      ...prev.openingStock,
                      [material]: { quantity, price }
                  }
              }));
          } catch (error: any) {
              toast('Failed to update opening stock', 'error');
          }
      }, []);
  
      const updateOpeningBrickStock = useCallback(async (q: number, v: number) => {
          try {
              setState(prev => ({
                  ...prev,
                  settings: {
                      ...prev.settings,
                      openingBrickStock: q,
                      openingBrickValue: v
                  }
              }));
          } catch (error: any) {
              toast('Failed to update opening brick stock', 'error');
          }
      }, []);
  
      const updateCompanyProfile = useCallback(async (p: Partial<CompanyProfile>) => {
          try {
              setState(prev => ({
                  ...prev,
                  settings: {
                      ...prev.settings,
                      companyProfile: { ...prev.settings.companyProfile, ...p }
                  }
              }));
              return true;
          } catch (error: any) {
              toast('Failed to update company profile', 'error');
              return false;
          }
      }, []);
  
      const saveInvoice = useCallback(async (inv: InvoiceDetails, sId: string) => {
          try {
              const invoiceId = generateId();
              setState(prev => ({
                  ...prev,
                  sales: prev.sales.map(s => 
                      s.id === sId 
                          ? { ...s, invoice: inv }
                          : s
                  )
              }));
              return invoiceId;
          } catch (error: any) {
              toast('Failed to save invoice', 'error');
              return null;
          }
      }, []);
  
      return {
          state, setState, updateRecipe, updateOpeningStock, updateOpeningBrickStock, updateCompanyProfile,
          addPurchase, updatePurchase, deletePurchases, addProductionRun, updateProductionRun, deleteProductionRuns,
          addSale, updateSale, deleteSales, addMultipleSales: () => ({ imported: 0, skipped: 0 }),
          addExpense, updateExpense, deleteExpenses, addVendor, updateVendor, deleteVendors,
          addWorkerGroup, updateWorkerGroup, assignWorkersToGroup, deleteWorkerGroups, addWorker, updateWorker, deleteWorkers,
          addWorkerAdvance, getWorkerAdvances, getWorkerAdvanceBalance, getWorkerSalaryDetails,
          upsertAttendanceRecord, deleteAttendanceRecords, addVendorPayment, deleteVendorPayments,
          addPaymentToPurchase, deletePaymentFromPurchase, addPaymentToSale, deletePaymentFromSale,
          markSaleAsPaid: async () => {}, markSaleAsUnpaid: async () => {}, addSalaryRecord, getSalaryRecordsByDate, getSalaryRecordsForWorker,
          updateSalaryRecordLocal, deleteSalaryRecordLocal, clearData: () => {}, loadSeedData: () => {},
          addVehicle, updateVehicle, deleteVehicles,
          addCustomExpenseCategory: () => {}, updateCustomExpenseCategory: () => {}, deleteExpenseCategory: () => {},
          addMaterial: () => {}, updateMaterial: () => {}, deleteMaterial: () => {},
          addMultiplePurchases: () => ({ imported: 0, skipped: 0 }), addMultipleProductionRuns: () => ({ imported: 0, skipped: 0 }),
          addMultipleExpenses: () => ({ imported: 0, skipped: 0 }), addMultipleVendors: () => ({ imported: 0, skipped: 0 }),
          importUnifiedStockRegister: async () => ({ sales: 0, production: 0, openingUpdated: false }),
          saveInvoice, getInvoicesForSale: async () => [], logInvoiceAction: () => {}, 
          undoStack: [], undoLastAction: () => {}, canUndo: false, redoStack: [], redoLastAction: () => {}, canRedo: false
      };
  };
