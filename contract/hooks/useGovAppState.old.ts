import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from '../../utils/toast';
import { 
    GovSiteState, Project, Supervisor, Vendor, Ledger, LedgerExpense, 
    MaterialPurchase, Plant, PlantLog, PlantExpense, VehicleMaster, VehicleLog, 
    OtherExpense, Bill, Commission, Attachment, Person, LedgerStatus, 
    GovAppStateHook, MaterialMaster, UndoLogEntry, BillStatus
} from '../types';
import { INITIAL_LEDGER_EXPENSE_CATEGORIES, INITIAL_OTHER_EXPENSE_CATEGORIES } from '../constants';

const LOCAL_STORAGE_KEY = 'contract_erp_state_v1';

const initialEmptyState: GovSiteState = {
    projects: [],
    supervisors: [],
    vendors: [],
    ledgers: [],
    ledger_expenses: [],
    material_master: [],
    material_purchases: [],
    plant: [],
    plant_logs: [],
    plant_expenses: [],
    vehicle_master: [],
    vehicle_logs: [],
    other_expenses: [],
    bills: [],
    commissions: [],
    attachments: [],
    people: [],
    inventory_movements: [],
    audit_log: [],
    undo_redo_log: [],
    ledger_expense_categories: INITIAL_LEDGER_EXPENSE_CATEGORIES,
    other_expense_categories: INITIAL_OTHER_EXPENSE_CATEGORIES,
};

const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const getInitialState = (): GovSiteState => {
    try {
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        return saved ? JSON.parse(saved) : initialEmptyState;
    } catch (e) {
        return initialEmptyState;
    }
};

export const useGovAppState = (): GovAppStateHook => {
    const [state, setState] = useState<GovSiteState>(getInitialState);
    const stateRef = useRef(state);
    
    // Keep ref updated for access in async functions
    useEffect(() => {
        stateRef.current = state;
    }, [state]);
    
    // Persist state to localStorage
    useEffect(() => {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    }, [state]);

    // ==================== PROJECT METHODS ====================
    const addProject = useCallback(async (project: Omit<Project, 'id' | 'created_at' | 'updated_at'>) => {
        const newProject: Project = {
            ...project,
            id: generateUUID(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        setState(prev => ({
            ...prev,
            projects: [...prev.projects, newProject]
        }));
        toast('Project added!', 'success');
    }, []);

    const updateProject = useCallback(async (id: string, updates: Partial<Project>) => {
        setState(prev => ({
            ...prev,
            projects: prev.projects.map(p => p.id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p)
        }));
        toast('Project updated!', 'success');
    }, []);

    const deleteProject = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            projects: prev.projects.filter(p => p.id !== id)
        }));
        toast('Project deleted!', 'success');
    }, []);

    // ==================== SUPERVISOR METHODS ====================
    const addSupervisor = useCallback(async (supervisor: Omit<Supervisor, 'id'>) => {
        const newSupervisor: Supervisor = {
            ...supervisor,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            supervisors: [...prev.supervisors, newSupervisor]
        }));
        toast('Supervisor added!', 'success');
    }, []);

    const updateSupervisor = useCallback(async (id: string, updates: Partial<Supervisor>) => {
        setState(prev => ({
            ...prev,
            supervisors: prev.supervisors.map(s => s.id === id ? { ...s, ...updates } : s)
        }));
        toast('Supervisor updated!', 'success');
    }, []);

    const deleteSupervisor = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            supervisors: prev.supervisors.filter(s => s.id !== id)
        }));
        toast('Supervisor deleted!', 'success');
    }, []);

    // ==================== VENDOR METHODS ====================
    const addVendor = useCallback(async (vendor: Omit<Vendor, 'id'>) => {
        const newVendor: Vendor = {
            ...vendor,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            vendors: [...prev.vendors, newVendor]
        }));
        toast('Vendor added!', 'success');
    }, []);

    const updateVendor = useCallback(async (id: string, updates: Partial<Vendor>) => {
        setState(prev => ({
            ...prev,
            vendors: prev.vendors.map(v => v.id === id ? { ...v, ...updates } : v)
        }));
        toast('Vendor updated!', 'success');
    }, []);

    const deleteVendor = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            vendors: prev.vendors.filter(v => v.id !== id)
        }));
        toast('Vendor deleted!', 'success');
    }, []);

    // ==================== LEDGER METHODS ====================
    const addLedger = useCallback(async (ledger: Omit<Ledger, 'id'>) => {
        const newLedger: Ledger = {
            ...ledger,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            ledgers: [...prev.ledgers, newLedger]
        }));
        toast('Ledger added!', 'success');
    }, []);

    const updateLedger = useCallback(async (id: string, updates: Partial<Ledger>) => {
        setState(prev => ({
            ...prev,
            ledgers: prev.ledgers.map(l => l.id === id ? { ...l, ...updates } : l)
        }));
        toast('Ledger updated!', 'success');
    }, []);

    const deleteLedger = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            ledgers: prev.ledgers.filter(l => l.id !== id)
        }));
        toast('Ledger deleted!', 'success');
    }, []);

    const addLedgerExpense = useCallback(async (expense: Omit<LedgerExpense, 'id'>) => {
        const newExpense: LedgerExpense = {
            ...expense,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            ledger_expenses: [...prev.ledger_expenses, newExpense]
        }));
        toast('Expense added!', 'success');
    }, []);

    const updateLedgerExpense = useCallback(async (id: string, updates: Partial<LedgerExpense>) => {
        setState(prev => ({
            ...prev,
            ledger_expenses: prev.ledger_expenses.map(e => e.id === id ? { ...e, ...updates } : e)
        }));
    }, []);

    const deleteLedgerExpense = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            ledger_expenses: prev.ledger_expenses.filter(e => e.id !== id)
        }));
    }, []);

    // ==================== MATERIAL METHODS ====================
    const addMaterialMaster = useCallback(async (material: Omit<MaterialMaster, 'id'>) => {
        const newMaterial: MaterialMaster = {
            ...material,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            material_master: [...prev.material_master, newMaterial]
        }));
        toast('Material added!', 'success');
    }, []);

    const updateMaterialMaster = useCallback(async (id: string, updates: Partial<MaterialMaster>) => {
        setState(prev => ({
            ...prev,
            material_master: prev.material_master.map(m => m.id === id ? { ...m, ...updates } : m)
        }));
    }, []);

    const deleteMaterialMaster = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            material_master: prev.material_master.filter(m => m.id !== id)
        }));
    }, []);

    const addMaterialPurchase = useCallback(async (purchase: Omit<MaterialPurchase, 'id'>) => {
        const newPurchase: MaterialPurchase = {
            ...purchase,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            material_purchases: [...prev.material_purchases, newPurchase]
        }));
        toast('Purchase added!', 'success');
    }, []);

    const updateMaterialPurchase = useCallback(async (id: string, updates: Partial<MaterialPurchase>) => {
        setState(prev => ({
            ...prev,
            material_purchases: prev.material_purchases.map(p => p.id === id ? { ...p, ...updates } : p)
        }));
    }, []);

    const deleteMaterialPurchase = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            material_purchases: prev.material_purchases.filter(p => p.id !== id)
        }));
    }, []);

    // ==================== PLANT METHODS ====================
    const addPlant = useCallback(async (plant: Omit<Plant, 'id'>) => {
        const newPlant: Plant = {
            ...plant,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            plant: [...prev.plant, newPlant]
        }));
        toast('Plant added!', 'success');
    }, []);

    const updatePlant = useCallback(async (id: string, updates: Partial<Plant>) => {
        setState(prev => ({
            ...prev,
            plant: prev.plant.map(p => p.id === id ? { ...p, ...updates } : p)
        }));
    }, []);

    const deletePlant = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            plant: prev.plant.filter(p => p.id !== id)
        }));
    }, []);

    const addPlantLog = useCallback(async (log: Omit<PlantLog, 'id'>) => {
        const newLog: PlantLog = {
            ...log,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            plant_logs: [...prev.plant_logs, newLog]
        }));
    }, []);

    const updatePlantLog = useCallback(async (id: string, updates: Partial<PlantLog>) => {
        setState(prev => ({
            ...prev,
            plant_logs: prev.plant_logs.map(l => l.id === id ? { ...l, ...updates } : l)
        }));
    }, []);

    const deletePlantLog = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            plant_logs: prev.plant_logs.filter(l => l.id !== id)
        }));
    }, []);

    const addPlantExpense = useCallback(async (expense: Omit<PlantExpense, 'id'>) => {
        const newExpense: PlantExpense = {
            ...expense,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            plant_expenses: [...prev.plant_expenses, newExpense]
        }));
    }, []);

    const updatePlantExpense = useCallback(async (id: string, updates: Partial<PlantExpense>) => {
        setState(prev => ({
            ...prev,
            plant_expenses: prev.plant_expenses.map(e => e.id === id ? { ...e, ...updates } : e)
        }));
    }, []);

    const deletePlantExpense = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            plant_expenses: prev.plant_expenses.filter(e => e.id !== id)
        }));
    }, []);

    // ==================== VEHICLE METHODS ====================
    const addVehicleMaster = useCallback(async (vehicle: Omit<VehicleMaster, 'id'>) => {
        const newVehicle: VehicleMaster = {
            ...vehicle,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            vehicle_master: [...prev.vehicle_master, newVehicle]
        }));
        toast('Vehicle added!', 'success');
    }, []);

    const updateVehicleMaster = useCallback(async (id: string, updates: Partial<VehicleMaster>) => {
        setState(prev => ({
            ...prev,
            vehicle_master: prev.vehicle_master.map(v => v.id === id ? { ...v, ...updates } : v)
        }));
    }, []);

    const deleteVehicleMaster = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            vehicle_master: prev.vehicle_master.filter(v => v.id !== id)
        }));
    }, []);

    const addVehicleLog = useCallback(async (log: Omit<VehicleLog, 'id'>) => {
        const newLog: VehicleLog = {
            ...log,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            vehicle_logs: [...prev.vehicle_logs, newLog]
        }));
    }, []);

    const updateVehicleLog = useCallback(async (id: string, updates: Partial<VehicleLog>) => {
        setState(prev => ({
            ...prev,
            vehicle_logs: prev.vehicle_logs.map(l => l.id === id ? { ...l, ...updates } : l)
        }));
    }, []);

    const deleteVehicleLog = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            vehicle_logs: prev.vehicle_logs.filter(l => l.id !== id)
        }));
    }, []);

    // ==================== OTHER EXPENSE METHODS ====================
    const addOtherExpense = useCallback(async (expense: Omit<OtherExpense, 'id'>) => {
        const newExpense: OtherExpense = {
            ...expense,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            other_expenses: [...prev.other_expenses, newExpense]
        }));
    }, []);

    const updateOtherExpense = useCallback(async (id: string, updates: Partial<OtherExpense>) => {
        setState(prev => ({
            ...prev,
            other_expenses: prev.other_expenses.map(e => e.id === id ? { ...e, ...updates } : e)
        }));
    }, []);

    const deleteOtherExpense = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            other_expenses: prev.other_expenses.filter(e => e.id !== id)
        }));
    }, []);

    // ==================== BILL METHODS ====================
    const addBill = useCallback(async (bill: Omit<Bill, 'id'>) => {
        const newBill: Bill = {
            ...bill,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            bills: [...prev.bills, newBill]
        }));
        toast('Bill added!', 'success');
    }, []);

    const updateBill = useCallback(async (id: string, updates: Partial<Bill>) => {
        setState(prev => ({
            ...prev,
            bills: prev.bills.map(b => b.id === id ? { ...b, ...updates } : b)
        }));
    }, []);

    const deleteBill = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            bills: prev.bills.filter(b => b.id !== id)
        }));
    }, []);

    // ==================== COMMISSION METHODS ====================
    const addCommission = useCallback(async (commission: Omit<Commission, 'id'>) => {
        const newCommission: Commission = {
            ...commission,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            commissions: [...prev.commissions, newCommission]
        }));
    }, []);

    const updateCommission = useCallback(async (id: string, updates: Partial<Commission>) => {
        setState(prev => ({
            ...prev,
            commissions: prev.commissions.map(c => c.id === id ? { ...c, ...updates } : c)
        }));
    }, []);

    const deleteCommission = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            commissions: prev.commissions.filter(c => c.id !== id)
        }));
    }, []);

    // ==================== ATTACHMENT METHODS ====================
    const addAttachment = useCallback(async (attachment: Omit<Attachment, 'id'>) => {
        const newAttachment: Attachment = {
            ...attachment,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            attachments: [...prev.attachments, newAttachment]
        }));
    }, []);

    const deleteAttachment = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            attachments: prev.attachments.filter(a => a.id !== id)
        }));
    }, []);

    // ==================== PERSON METHODS ====================
    const addPerson = useCallback(async (person: Omit<Person, 'id'>) => {
        const newPerson: Person = {
            ...person,
            id: generateUUID()
        };
        setState(prev => ({
            ...prev,
            people: [...prev.people, newPerson]
        }));
    }, []);

    const updatePerson = useCallback(async (id: string, updates: Partial<Person>) => {
        setState(prev => ({
            ...prev,
            people: prev.people.map(p => p.id === id ? { ...p, ...updates } : p)
        }));
    }, []);

    const deletePerson = useCallback(async (id: string) => {
        setState(prev => ({
            ...prev,
            people: prev.people.filter(p => p.id !== id)
        }));
    }, []);

    // ==================== SETTINGS METHODS ====================
    const addLedgerExpenseCategory = useCallback(async (category: string) => {
        setState(prev => ({
            ...prev,
            ledger_expense_categories: [...(prev.ledger_expense_categories || []), category]
        }));
    }, []);

    const removeLedgerExpenseCategory = useCallback(async (category: string) => {
        setState(prev => ({
            ...prev,
            ledger_expense_categories: (prev.ledger_expense_categories || []).filter(c => c !== category)
        }));
    }, []);

    const addOtherExpenseCategory = useCallback(async (category: string) => {
        setState(prev => ({
            ...prev,
            other_expense_categories: [...(prev.other_expense_categories || []), category]
        }));
    }, []);

    const removeOtherExpenseCategory = useCallback(async (category: string) => {
        setState(prev => ({
            ...prev,
            other_expense_categories: (prev.other_expense_categories || []).filter(c => c !== category)
        }));
    }, []);

    // ==================== RETURN HOOK ====================
    return {
        state,
        setState,
        addProject, updateProject, deleteProject: deleteProject as any,
        addSupervisor, updateSupervisor, deleteSupervisor: deleteSupervisor as any,
        addVendor, updateVendor, deleteVendor: deleteVendor as any,
        addLedger, updateLedger, deleteLedger: deleteLedger as any,
        addLedgerExpense, updateLedgerExpense, deleteLedgerExpense: deleteLedgerExpense as any,
        addMaterialMaster, updateMaterialMaster, deleteMaterialMaster: deleteMaterialMaster as any,
        addMaterialPurchase, updateMaterialPurchase, deleteMaterialPurchase: deleteMaterialPurchase as any,
        addPlant, updatePlant, deletePlant: deletePlant as any,
        addPlantLog, updatePlantLog, deletePlantLog: deletePlantLog as any,
        addPlantExpense, updatePlantExpense, deletePlantExpense: deletePlantExpense as any,
        addVehicleMaster, updateVehicleMaster, deleteVehicleMaster: deleteVehicleMaster as any,
        addVehicleLog, updateVehicleLog, deleteVehicleLog: deleteVehicleLog as any,
        addOtherExpense, updateOtherExpense, deleteOtherExpense: deleteOtherExpense as any,
        addBill, updateBill, deleteBill: deleteBill as any,
        addCommission, updateCommission, deleteCommission: deleteCommission as any,
        addAttachment, deleteAttachment: deleteAttachment as any,
        addPerson, updatePerson, deletePerson: deletePerson as any,
        addLedgerExpenseCategory, removeLedgerExpenseCategory,
        addOtherExpenseCategory, removeOtherExpenseCategory,
        clearData: () => setState(initialEmptyState),
        loadSeedData: () => {}
    } as any as GovAppStateHook;
};
