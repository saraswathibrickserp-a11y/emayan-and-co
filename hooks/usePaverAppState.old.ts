import { useState, useEffect, useCallback, useRef } from 'react';
import { 
    PaverAppState, PaverAppStateHook, PaverMaterial, PaverVendor, PaverPurchase, PaverProductionRun, PaverSale, PaverExpense,
    PaverWorker, PaverWorkerGroup, PaverRecipe, PaverCompanyProfile, PaymentStatus, PaverSalaryRecord, PaverWorkerAdvance,
    PaverAttendanceRecord, PaverSalaryMode, PaverWorkerStatus, PaverAttendanceStatus, PaverAssignedWorker, PaverLabourType, PaverMaterialLedgers, PaverAttendanceSource, PaverPayment, PaverVehicle, PaverPurchasePayment, PaverVendorPayment
  } from '../types-paver';
  import { 
    PAVER_MATERIALS, INITIAL_PAVER_RECIPE, INITIAL_PAVER_OPENING_STOCK, INITIAL_PAVER_COMPANY_PROFILE
  } from '../constants-paver';
  import { toast } from '../utils/toast';
  import { getTodayDateString } from '../utils/formatters';
  import { StorageManager } from '../utils/storageManager';
  
  const LOCAL_STORAGE_KEY = 'paver_erp_state_v1';
  const storageManager = new StorageManager({
      key: LOCAL_STORAGE_KEY,
      version: 'v1',
      debug: true // Enable debug logging for troubleshooting
  });

  // Helper to generate unique IDs
  const generateId = (): string => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  export const usePaverAppState = (): PaverAppStateHook => {
      // Use initial state by default for immediate hydration if no cache exists
      const getInitialState = (): PaverAppState => {
          try {
              const saved = storageManager.load();
              if (saved) {
                  console.log('[usePaverAppState] Loaded state from localStorage:', saved);
                  return saved;
              }
              console.log('[usePaverAppState] No saved state, using initial state');
              return {
                  materials: PAVER_MATERIALS,
                  recipe: INITIAL_PAVER_RECIPE,
                  openingStock: INITIAL_PAVER_OPENING_STOCK,
                  vendors: [],
                  purchases: [],
                  productionRuns: [],
                  sales: [],
                  expenses: [],
                  salaryRecords: [],
                  workerGroups: [],
                  workers: [],
                  attendanceRecords: [],
                  vendorPayments: [],
                  activityLog: [],
                  customExpenseCategories: [],
                  deletedDefaultCategories: [],
                  vehicles: [],
                  settings: { 
                      companyProfile: INITIAL_PAVER_COMPANY_PROFILE, 
                      openingUnitStock: 0, 
                      openingUnitValue: 0 
                  },
                  workerAdvances: [],
              };
          } catch (e) {
              console.error('[usePaverAppState] Error loading state:', e);
              return {
                  materials: PAVER_MATERIALS,
                  recipe: INITIAL_PAVER_RECIPE,
                  openingStock: INITIAL_PAVER_OPENING_STOCK,
                  vendors: [],
                  purchases: [],
                  productionRuns: [],
                  sales: [],
                  expenses: [],
                  salaryRecords: [],
                  workerGroups: [],
                  workers: [],
                  attendanceRecords: [],
                  vendorPayments: [],
                  activityLog: [],
                  customExpenseCategories: [],
                  deletedDefaultCategories: [],
                  vehicles: [],
                  settings: { 
                      companyProfile: INITIAL_PAVER_COMPANY_PROFILE, 
                      openingUnitStock: 0, 
                      openingUnitValue: 0 
                  },
                  workerAdvances: [],
              };
          }
      };

      const [state, setState] = useState<PaverAppState>(getInitialState);
      const materialNameToId = useRef<Record<string, number>>({});
      const activeRecipeId = useRef<number | null>(null);
  
      // Persist state changes to local storage for instant hydration on next refresh
      useEffect(() => {
          const saved = storageManager.save(state);
          if (saved) {
              console.log('[usePaverAppState] State saved to localStorage successfully');
          } else {
              console.error('[usePaverAppState] Failed to save state to localStorage');
              toast('Warning: Failed to save data to browser storage', 'warning');
          }
      }, [state]);
  
      const addWorkerGroup = useCallback(async (g: Omit<PaverWorkerGroup, 'id' | 'createdAt'>) => {
          try {
              const newGroup: PaverWorkerGroup = {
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
  
      const updateWorkerGroup = useCallback(async (g: PaverWorkerGroup) => {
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
  
      const addWorker = useCallback(async (w: Omit<PaverWorker, 'id' | 'workerId' | 'createdAt'>) => {
          try {
              const workerId = `W-${Date.now().toString().slice(-4)}`;
              const newWorker: PaverWorker = {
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
  
      const updateWorker = useCallback(async (w: PaverWorker) => {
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
  
      const addWorkerAdvance = useCallback(async (advance: Omit<PaverWorkerAdvance, 'id'>) => {
          try {
              const newAdvance: PaverWorkerAdvance = {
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
  
      const getWorkerAdvances = useCallback(async (workerId: string): Promise<PaverWorkerAdvance[]> => {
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
  
      const updateOpeningBrickStock = useCallback(async (q: number, v: number) => {
          try {
              setState(prev => ({
                  ...prev,
                  settings: {
                      ...prev.settings,
                      openingUnitStock: 0,
                      openingUnitValue: 0,
                  }
              }));
          } catch (error: any) {
              toast('Failed to update opening brick stock', 'error');
          }
      }, []);
  
      // RULE 1: Vendors are now GLOBAL (managed in General tab)
      // Removed: addVendor, updateVendor, deleteVendors
      // Use useGlobalVendors() hook instead for vendor management
      // Components should import: const vendors = useGlobalVendors();
      const addVendor = useCallback(async (v: Omit<PaverVendor, 'id'>) => {
          toast('⚠️ Vendors are managed globally in General (All) tab', 'info');
      }, []);
  
      const updateVendor = useCallback(async (v: PaverVendor) => {
          toast('⚠️ Vendors are managed globally in General (All) tab', 'info');
      }, []);
  
      const deleteVendors = useCallback(async (ids: string[]) => {
          toast('⚠️ Vendors are managed globally in General (All) tab', 'info');
      }, []);
  
      const addPurchase = useCallback(async (p: Omit<PaverPurchase, 'id' | 'payments' | 'paymentStatus'>) => {
          try {
              const newPurchase: PaverPurchase = {
                  ...p,
                  id: generateId(),
                  payments: [],
                  paymentStatus: 'Unpaid'
              };
              console.log('[usePaverAppState] Adding purchase:', newPurchase);
              setState(prev => ({
                  ...prev,
                  purchases: [...prev.purchases, newPurchase]
              }));
              toast('Purchase added successfully!', 'success');
              console.log('[usePaverAppState] Purchase added successfully');
              return true;
          } catch (error: any) {
              console.error('[usePaverAppState] Error adding purchase:', error);
              toast(error?.message || 'Failed to add purchase', 'error');
              return false;
          }
      }, []);
  
      const updatePurchase = useCallback(async (p: PaverPurchase) => {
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
  
      const addPaymentToPurchase = useCallback(async (pId: string, pay: Omit<PaverPayment, 'id' | 'purchaseId'>) => {
          try {
              const newPayment: PaverPurchasePayment = {
                  ...pay,
                  id: generateId(),
                  purchaseId: pId,
                  date: pay.date || getTodayDateString(),
                  amount: pay.amount || 0,
                  mode: pay.mode || 'Cash',
                  notes: pay.notes
              };
              setState(prev => ({
                  ...prev,
                  purchases: prev.purchases.map(p => 
                      p.id === pId 
                          ? { ...p, payments: [...(p.payments || []), newPayment] }
                          : p
                  )
              }));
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
  
      const addProductionRun = useCallback(async (run: Omit<PaverProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>, materialLedgers: PaverMaterialLedgers) => {
          try {
              let totalMaterialCost = 0;
              state.materials.forEach(mat => {
                  totalMaterialCost += (run.recipeUsed[mat] || 0) * run.unitsProduced * (materialLedgers[mat]?.avgCost || 0);
              });
              const newRun: PaverProductionRun = {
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
                  if (run.assignedWorkers && run.assignedWorkers.length > 0) {
                      const atts = run.assignedWorkers.map(aw => ({
                          id: generateId(),
                          workerId: aw.worker_id,
                          date: run.date,
                          status: 'Present' as PaverAttendanceStatus,
                          otHours: 0,
                          notes: '',
                          source: 'Production' as PaverAttendanceSource,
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
  
      const updateProductionRun = useCallback(async (run: Pick<PaverProductionRun, 'id' | 'date' | 'unitsProduced' | 'recipeUsed'>, materialLedgers: PaverMaterialLedgers, assignedWorkers?: PaverAssignedWorker[]) => {
          try {
              let totalMaterialCost = 0;
              state.materials.forEach(mat => {
                  totalMaterialCost += (run.recipeUsed[mat] || 0) * run.unitsProduced * (materialLedgers[mat]?.avgCost || 0);
              });
              setState(prev => {
                  const updated = {
                      ...prev,
                      productionRuns: prev.productionRuns.map(pr => 
                          pr.id === run.id 
                              ? { ...pr, date: run.date, unitsProduced: run.unitsProduced, recipeUsed: run.recipeUsed, totalMaterialCost, assignedWorkers: assignedWorkers || pr.assignedWorkers }
                              : pr
                      )
                  };
                  if (assignedWorkers && assignedWorkers.length > 0) {
                      const newAtts = assignedWorkers.map(aw => ({
                          id: generateId(),
                          workerId: aw.worker_id,
                          date: run.date,
                          status: 'Present' as PaverAttendanceStatus,
                          otHours: 0,
                          notes: '',
                          source: 'Production' as PaverAttendanceSource,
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
  
      const addSale = useCallback(async (s: Omit<PaverSale, 'id' | 'paymentStatus' | 'payments'> & { assignedWorkers?: PaverAssignedWorker[]; vehicleId?: string; driverId?: string; }) => {
          try {
              const newSale: PaverSale = {
                  id: generateId(),
                  date: s.date,
                  particulars: s.particulars,
                  billNo: s.billNo,
                  unitsSold: s.unitsSold,
                  pricePerUnit: s.pricePerUnit,
                  amount: s.amount,
                  previousBalance: s.previousBalance || 0,
                  paymentStatus: 'Unpaid',
                  payments: [],
                  labourType: s.labourType || 'Nil',
                  pieceRate: s.pieceRate || 0,
                  assignedWorkers: s.assignedWorkers || [],
                  vehicleId: s.vehicleId,
                  driverId: s.driverId
              };
              
              setState(prev => {
                  const updated = {
                      ...prev,
                      sales: [...prev.sales, newSale]
                  };
                  
                  const attRecords: PaverAttendanceRecord[] = [];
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
          } catch (error: any) {
              toast('Failed to add sale', 'error');
          }
      }, []);
  
      const updateSale = useCallback(async (s: PaverSale) => {
          try {
              setState(prev => {
                  const updated = {
                      ...prev,
                      sales: prev.sales.map(sale => sale.id === s.id ? s : sale)
                  };
                  
                  const attRecords: PaverAttendanceRecord[] = [];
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
  
      const addPaymentToSale = useCallback(async (sId: string, pay: Omit<PaverPayment, 'id'>) => {
          try {
              const newPayment: PaverPayment = {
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
  
      const addExpense = useCallback(async (e: Omit<PaverExpense, 'id'>) => {
          try {
              const newExpense: PaverExpense = {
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
  
      const updateExpense = useCallback(async (e: PaverExpense) => {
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
  
      const upsertAttendanceRecord = useCallback(async (r: Partial<PaverAttendanceRecord> & { date: string; workerId: string; source: PaverAttendanceSource; }) => {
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
                              { id: generateId(), ...r, status: r.status || 'Present' } as PaverAttendanceRecord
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
  
      const addSalaryRecord = useCallback(async (record: Omit<PaverSalaryRecord, 'id' | 'workers'>) => {
          try {
              const newRecord: PaverSalaryRecord = {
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
  
      const updateRecipe = useCallback(async (material: PaverMaterial, value: number) => {
          try {
              setState(prev => ({
                  ...prev,
                  recipe: { ...prev.recipe, [material]: value }
              }));
          } catch (error: any) {
              toast('Failed to update recipe', 'error');
          }
      }, []);
  
      const updateOpeningStock = useCallback(async (material: PaverMaterial, quantity: number, price: number) => {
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
  
      const updateCompanyProfile = useCallback(async (p: Partial<PaverCompanyProfile>) => {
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
  
      const addVehicle = useCallback(async (v: Omit<PaverVehicle, 'id'>) => {
          try {
              const newVehicle: PaverVehicle = {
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
  
      const updateVehicle = useCallback(async (v: PaverVehicle) => {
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

      // Missing stub implementations for interface compliance
      const updateOpeningUnitStock = useCallback(async (quantity: number, value: number) => {
          // Stub implementation
      }, []);

      const getWorkerSalaryDetails = useCallback(async (workerId: string) => {
          // Stub implementation
          return null;
      }, []);

      const addVendorPayment = useCallback(async (payment: Omit<PaverVendorPayment, 'id'>) => {
          setState(prev => ({
              ...prev,
              vendorPayments: [...prev.vendorPayments, { ...payment, id: generateId() } as PaverVendorPayment]
          }));
      }, []);

      const deleteVendorPayments = useCallback(async (ids: string[]) => {
          setState(prev => ({
              ...prev,
              vendorPayments: prev.vendorPayments.filter(p => !ids.includes(p.id))
          }));
      }, []);

      const markSaleAsPaid = useCallback(async (saleId: string) => {
          setState(prev => ({
              ...prev,
              sales: prev.sales.map(s => s.id === saleId ? { ...s, paymentStatus: 'Paid' as PaymentStatus } : s)
          }));
      }, []);

      const markSaleAsUnpaid = useCallback(async (saleId: string) => {
          setState(prev => ({
              ...prev,
              sales: prev.sales.map(s => s.id === saleId ? { ...s, paymentStatus: 'Unpaid' as PaymentStatus } : s)
          }));
      }, []);

      const getSalaryRecordsByDate = useCallback(async (date: string) => {
          return state.salaryRecords.filter(sr => sr.date === date);
      }, [state.salaryRecords]);

      const getSalaryRecordsForWorker = useCallback(async (workerId: string) => {
          return state.salaryRecords.filter(sr => sr.worker_id === workerId);
      }, [state.salaryRecords]);

      const updateSalaryRecordLocal = useCallback(async (id: string, updates: Partial<PaverSalaryRecord>) => {
          setState(prev => ({
              ...prev,
              salaryRecords: prev.salaryRecords.map(sr => sr.id === id ? { ...sr, ...updates, id: sr.id, worker_id: sr.worker_id, date: sr.date } : sr)
          }));
      }, []);

      const deleteSalaryRecordLocal = useCallback(async (id: string) => {
          setState(prev => ({
              ...prev,
              salaryRecords: prev.salaryRecords.filter(sr => sr.id !== id)
          }));
          return true;
      }, []);

      const clearData = useCallback(() => {
          setState({
              materials: PAVER_MATERIALS,
              recipe: INITIAL_PAVER_RECIPE,
              openingStock: INITIAL_PAVER_OPENING_STOCK,
              vendors: [],
              purchases: [],
              productionRuns: [],
              sales: [],
              expenses: [],
              salaryRecords: [],
              workerGroups: [],
              workers: [],
              attendanceRecords: [],
              vendorPayments: [],
              activityLog: [],
              customExpenseCategories: [],
              deletedDefaultCategories: [],
              vehicles: [],
              settings: { 
                  companyProfile: INITIAL_PAVER_COMPANY_PROFILE, 
                  openingUnitStock: 0, 
                  openingUnitValue: 0 
              },
              workerAdvances: [],
          });
      }, []);

      const loadSeedData = useCallback(() => {
          // Stub implementation
      }, []);

      const saveInvoice = useCallback(async (invoiceDetails: any, saleId: string) => {
          // Stub implementation
          return null;
      }, []);

      const getInvoicesForSale = useCallback(async (saleId: string) => {
          // Stub implementation
          return [];
      }, []);

      const logInvoiceAction = useCallback((invoiceId: string, action: string, oldValue?: any, newValue?: any) => {
          // Stub implementation
      }, []);
  
      return {
          state, setState, updateRecipe, updateOpeningStock, updateOpeningUnitStock, updateOpeningBrickStock, updateCompanyProfile,
          addPurchase, updatePurchase, deletePurchases, addProductionRun, updateProductionRun, deleteProductionRuns,
          addSale, updateSale, deleteSales, addMultipleSales: () => ({ imported: 0, skipped: 0 }),
          addExpense, updateExpense, deleteExpenses, addVendor, updateVendor, deleteVendors,
          addWorkerGroup, updateWorkerGroup, assignWorkersToGroup, deleteWorkerGroups, addWorker, updateWorker, deleteWorkers,
          addWorkerAdvance, getWorkerAdvances, getWorkerAdvanceBalance,
          getWorkerSalaryDetails,
          upsertAttendanceRecord, deleteAttendanceRecords,
          addVendorPayment, deleteVendorPayments,
          addPaymentToPurchase, deletePaymentFromPurchase, addPaymentToSale, deletePaymentFromSale,
          markSaleAsPaid, markSaleAsUnpaid,
          addSalaryRecord, 
          getSalaryRecordsByDate, getSalaryRecordsForWorker, updateSalaryRecordLocal, deleteSalaryRecordLocal,
          addCustomExpenseCategory: () => {}, updateCustomExpenseCategory: () => {}, deleteExpenseCategory: () => {},
          addMaterial: () => {}, updateMaterial: () => {}, deleteMaterial: () => {},
          addMultiplePurchases: () => ({ imported: 0, skipped: 0 }), addMultipleProductionRuns: () => ({ imported: 0, skipped: 0 }),
          addMultipleExpenses: () => ({ imported: 0, skipped: 0 }), addMultipleVendors: () => ({ imported: 0, skipped: 0 }),
          importUnifiedStockRegister: async () => ({ sales: 0, production: 0, openingUpdated: false }),
          addVehicle, updateVehicle, deleteVehicles,
          saveInvoice, getInvoicesForSale, logInvoiceAction,
          loadSeedData, clearData,
          undoStack: [], undoLastAction: () => {}, canUndo: false, redoStack: [], redoLastAction: () => {}, canRedo: false
      };
  };
