import { useState, useEffect, useCallback, useRef } from 'react';
import {
    PaverAppState, PaverMaterial, PaverPurchase, PaverProductionRun, PaverSale, PaverExpense,
    PaverMaterialLedgers, PaverAppStateHook, PaverVendor, PaverPayment, PaymentStatus,
    PaverUndoableAction, PaverVendorPayment, PaverWorker, PaverWorkerGroup, PaverAttendanceRecord,
    PaverAttendanceStatus, PaverRecipe, PaverCompanyProfile, PaverPurchasePayment,
    PaverInvoiceDetails, PaverSalaryRecord, PaverWorkerAdvance,
    PaverAssignedWorker, PaverLabourType, PaverWorkerSalaryBreakdown, PaverProductionContribution, PaverSalesContribution, PaverAttendanceContribution, PaverActivityLogEntry, PaverAttendanceSource, PaverVehicle
} from '../types-paver';
import { INITIAL_PAVER_COMPANY_PROFILE } from '../constants-paver';
import { toast } from '../utils/toast';
import { db } from '../utils/supabaseHelpers';

const EMPTY_STATE: PaverAppState = {
    materials: [],
    recipe: {},
    openingStock: {},
    purchases: [],
    productionRuns: [],
    sales: [],
    expenses: [],
    vendors: [],
    vendorPayments: [],
    workers: [],
    workerGroups: [],
    workerAdvances: [],
    attendanceRecords: [],
    salaryRecords: [],
    activityLog: [],
    customExpenseCategories: [],
    deletedDefaultCategories: [],
    vehicles: [],
    settings: {
        companyProfile: INITIAL_PAVER_COMPANY_PROFILE,
        openingUnitStock: 0,
        openingUnitValue: 0,
    },
};

export const usePaverAppState = (): PaverAppStateHook => {
    const [state, setState] = useState<PaverAppState>(EMPTY_STATE);
    const paverMaterialNameToId = useRef<Record<string, number>>({});
    const paverMaterialIdToName = useRef<Record<number, string>>({});

    // ==================== LOAD FROM SUPABASE ====================
    useEffect(() => { loadFromSupabase(); }, []);

    async function loadFromSupabase() {
        try {
            const s = db();
            const [
                paverMaterialsRes, paverProductionRes, paverRecipesRes,
                vendorsRes, vendorPaymentsRes, workersRes, workerGroupsRes,
                workerAdvancesRes, attendanceRes, salaryRes, vehiclesRes,
                activityRes,
            ] = await Promise.all([
                s.from('paver_materials').select('*').order('id'),
                s.from('paver_production_runs').select('*').order('date', { ascending: false }),
                s.from('paver_recipes').select('*, paver_materials(name)'),
                s.from('vendors').select('*').order('vendor_name'),
                s.from('vendor_payments').select('*'),
                s.from('workers').select('*').order('name'),
                s.from('worker_groups').select('*').order('group_name'),
                s.from('worker_advances').select('*'),
                s.from('attendance_records').select('*'),
                s.from('salary_records').select('*'),
                s.from('vehicles').select('*'),
                s.from('activity_log').select('*').order('timestamp', { ascending: false }).limit(100),
            ]);

            // Build paver material mappings
            const paverMats = paverMaterialsRes.data || [];
            const nameToId: Record<string, number> = {};
            const idToName: Record<number, string> = {};
            paverMats.forEach(m => { nameToId[m.name] = m.id; idToName[m.id] = m.name; });
            paverMaterialNameToId.current = nameToId;
            paverMaterialIdToName.current = idToName;

            // Build paver recipe from paver_recipes
            const recipe: Record<string, number> = {};
            if (paverRecipesRes.data) {
                paverRecipesRes.data.forEach((pr: any) => {
                    const name = pr.paver_materials?.name || idToName[pr.material_id];
                    if (name) recipe[name] = Number(pr.quantity_per_unit);
                });
            }
            paverMats.forEach(m => { if (!(m.name in recipe)) recipe[m.name] = 0; });

            // Build opening stock from paver_materials opening fields
            const openingStock: Record<string, { quantity: number; price: number }> = {};
            paverMats.forEach(m => {
                openingStock[m.name] = { quantity: Number(m.opening_quantity || 0), price: Number(m.opening_rate || 0) };
            });

            const vendors: PaverVendor[] = (vendorsRes.data || []).map((v: any) => ({
                id: v.id, name: v.vendor_name, contactPerson: v.contact_person, phone: v.phone_number,
                email: v.email, address: v.address, paymentTerms: v.payment_terms, openingBalance: Number(v.opening_balance || 0),
            }));
            const vendorPayments: PaverVendorPayment[] = (vendorPaymentsRes.data || []).map((vp: any) => ({
                id: vp.id, vendorId: vp.vendor_id, date: vp.date, amount: Number(vp.amount), mode: vp.mode, notes: vp.notes,
            }));
            const workers: PaverWorker[] = (workersRes.data || []).map((w: any) => ({
                id: w.id, workerId: w.worker_id, name: w.name, mobile: w.mobile, address: w.address,
                designation: w.designation, groupId: w.group_id || undefined, joiningDate: w.joining_date,
                status: w.status || 'ACTIVE', openingAdvance: Number(w.opening_advance || 0),
                salaryMode: w.salary_mode || 'REGULAR', dailyWage: Number(w.daily_wage || 0),
                pieceRate: Number(w.piece_rate || 0), createdAt: w.created_at,
            }));
            const workerGroups: PaverWorkerGroup[] = (workerGroupsRes.data || []).map((wg: any) => ({
                id: wg.id, groupName: wg.group_name, salaryMode: wg.salary_mode || 'REGULAR',
                dailyWage: Number(wg.daily_wage || 0), pieceRate: Number(wg.piece_rate || 0),
                pieceUnit: wg.piece_unit, createdAt: wg.created_at,
            }));
            const workerAdvances: PaverWorkerAdvance[] = (workerAdvancesRes.data || []).map((wa: any) => ({
                id: wa.id, workerId: wa.worker_id, date: wa.date, amount: Number(wa.amount), notes: wa.notes,
            }));
            const attendanceRecords: PaverAttendanceRecord[] = (attendanceRes.data || []).map((ar: any) => ({
                id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status,
                otHours: Number(ar.ot_hours || 0), notes: ar.notes, source: ar.source, sourceRefId: ar.source_ref_id,
            }));
            const salaryRecords: PaverSalaryRecord[] = (salaryRes.data || []).map((sr: any) => ({
                id: sr.id, worker_id: sr.worker_id, date: sr.date,
                gross_salary: Number(sr.gross_salary), salary: Number(sr.salary), advance_deducted: Number(sr.advance_deducted || 0),
            }));
            const vehicles: PaverVehicle[] = (vehiclesRes.data || []).map((v: any) => ({
                id: v.id, vehicleNumber: v.vehicle_number, vehicleType: v.vehicle_type, ownerName: v.owner_name,
            }));
            const activityLog: PaverActivityLogEntry[] = (activityRes.data || []).map((al: any) => ({
                id: al.id, timestamp: al.timestamp, type: al.type, description: al.description, details: al.details || {},
            }));

            const productionRuns: PaverProductionRun[] = (paverProductionRes.data || []).map((pr: any) => ({
                id: pr.id, date: pr.date, unitsProduced: pr.quantity_produced, bricksProduced: pr.quantity_produced,
                totalMaterialCost: Number(pr.total_material_cost), assignedWorkers: pr.assigned_workers || [],
                recipeUsed: recipe, materialConsumption: {},
            }));

            setState({
                materials: paverMats.map(m => m.name), recipe, openingStock,
                purchases: [], productionRuns, sales: [], expenses: [],
                vendors, vendorPayments, workers, workerGroups, workerAdvances,
                attendanceRecords, salaryRecords, activityLog,
                customExpenseCategories: [], deletedDefaultCategories: [],
                vehicles,
                settings: { companyProfile: INITIAL_PAVER_COMPANY_PROFILE, openingUnitStock: 0, openingUnitValue: 0 },
            });
        } catch (error: any) {
            console.error('[usePaverAppState] Failed to load from Supabase:', error);
            toast('Failed to load Paver data from database', 'error');
        }
    }

    // ==================== WORKER GROUP METHODS (shared tables) ====================
    const addWorkerGroup = useCallback(async (g: Omit<PaverWorkerGroup, 'id' | 'createdAt'>) => {
        try {
            const { data, error } = await db().from('worker_groups').insert({
                group_name: g.groupName, salary_mode: g.salaryMode,
                daily_wage: g.dailyWage || 0, piece_rate: g.pieceRate || 0, piece_unit: g.pieceUnit || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, workerGroups: [...prev.workerGroups, { id: data.id, groupName: data.group_name, salaryMode: data.salary_mode, dailyWage: Number(data.daily_wage || 0), pieceRate: Number(data.piece_rate || 0), pieceUnit: data.piece_unit, createdAt: data.created_at }] }));
            toast('Worker group created!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to create worker group', 'error'); }
    }, []);

    const updateWorkerGroup = useCallback(async (g: PaverWorkerGroup) => {
        try {
            const { error } = await db().from('worker_groups').update({ group_name: g.groupName, salary_mode: g.salaryMode, daily_wage: g.dailyWage || 0, piece_rate: g.pieceRate || 0, piece_unit: g.pieceUnit || null }).eq('id', g.id);
            if (error) throw error;
            setState(prev => ({ ...prev, workerGroups: prev.workerGroups.map(wg => wg.id === g.id ? g : wg) }));
            toast('Worker group updated!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update worker group', 'error'); }
    }, []);

    const deleteWorkerGroups = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('worker_groups').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, workerGroups: prev.workerGroups.filter(wg => !ids.includes(wg.id)) }));
            toast('Worker group(s) deleted.', 'success');
        } catch (error: any) { toast('Failed to delete worker group', 'error'); }
    }, []);

    const assignWorkersToGroup = useCallback(async (groupId: string, workerIds: string[]) => {
        try {
            await db().from('workers').update({ group_id: null }).eq('group_id', groupId);
            if (workerIds.length > 0) await db().from('workers').update({ group_id: groupId }).in('id', workerIds);
            setState(prev => ({ ...prev, workers: prev.workers.map(w => { if (workerIds.includes(w.id)) return { ...w, groupId }; if (w.groupId === groupId) return { ...w, groupId: undefined }; return w; }) }));
        } catch (error: any) { toast('Failed to assign workers', 'error'); }
    }, []);

    // ==================== WORKER METHODS ====================
    const addWorker = useCallback(async (w: Omit<PaverWorker, 'id' | 'workerId' | 'createdAt'>) => {
        try {
            const workerId = `W-${Date.now().toString().slice(-4)}`;
            const { data, error } = await db().from('workers').insert({ worker_id: workerId, name: w.name, mobile: w.mobile || null, address: w.address || null, designation: w.designation || null, group_id: w.groupId || null, joining_date: w.joiningDate, status: w.status || 'ACTIVE', opening_advance: w.openingAdvance || 0, salary_mode: w.salaryMode || 'REGULAR', daily_wage: w.dailyWage || 0, piece_rate: w.pieceRate || 0 }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, workers: [...prev.workers, { id: data.id, workerId: data.worker_id, name: data.name, mobile: data.mobile, address: data.address, designation: data.designation, groupId: data.group_id || undefined, joiningDate: data.joining_date, status: data.status || 'ACTIVE', openingAdvance: Number(data.opening_advance || 0), salaryMode: data.salary_mode || 'REGULAR', dailyWage: Number(data.daily_wage || 0), pieceRate: Number(data.piece_rate || 0), createdAt: data.created_at }] }));
            toast('Worker added!', 'success'); return 'OK';
        } catch (error: any) { toast(error?.message || 'Failed to add worker', 'error'); return ''; }
    }, []);

    const updateWorker = useCallback(async (w: PaverWorker) => {
        try {
            const { error } = await db().from('workers').update({ name: w.name, mobile: w.mobile || null, address: w.address || null, designation: w.designation || null, group_id: w.groupId || null, status: w.status, salary_mode: w.salaryMode, daily_wage: w.dailyWage, piece_rate: w.pieceRate }).eq('id', w.id);
            if (error) throw error;
            setState(prev => ({ ...prev, workers: prev.workers.map(worker => worker.id === w.id ? w : worker) }));
            toast('Worker updated.', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update worker', 'error'); }
    }, []);

    const deleteWorkers = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('workers').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, workers: prev.workers.filter(w => !ids.includes(w.id)) }));
            toast('Worker(s) removed.', 'success');
        } catch (error: any) { toast('Failed to delete workers', 'error'); }
    }, []);

    // ==================== ADVANCE & SALARY ====================
    const addWorkerAdvance = useCallback(async (advance: Omit<PaverWorkerAdvance, 'id'>) => {
        try {
            const { data, error } = await db().from('worker_advances').insert({ worker_id: advance.workerId, amount: advance.amount, date: advance.date, notes: advance.notes || null }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, workerAdvances: [...prev.workerAdvances, { id: data.id, workerId: data.worker_id, date: data.date, amount: Number(data.amount), notes: data.notes }] }));
            toast('Advance recorded!', 'success');
        } catch (error: any) { toast('Failed to record advance', 'error'); }
    }, []);

    const getWorkerAdvances = useCallback(async (workerId: string) => {
        return state.workerAdvances.filter(wa => wa.workerId === workerId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [state.workerAdvances]);

    const getWorkerAdvanceBalance = useCallback(async (workerId: string) => {
        const worker = state.workers.find(w => w.id === workerId);
        const opening = worker?.openingAdvance || 0;
        const totalAdvances = state.workerAdvances.filter(wa => wa.workerId === workerId).reduce((sum, a) => sum + a.amount, 0);
        const totalRecovered = state.salaryRecords.filter(sr => sr.worker_id === workerId).reduce((sum, s) => sum + (s.advance_deducted || 0), 0);
        return opening + totalAdvances - totalRecovered;
    }, [state.workers, state.workerAdvances, state.salaryRecords]);

    const getSalaryRecordsForWorker = useCallback(async (workerId: string) => {
        return state.salaryRecords.filter(sr => sr.worker_id === workerId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [state.salaryRecords]);

    const getWorkerSalaryDetails = useCallback(async (workerId: string): Promise<PaverWorkerSalaryBreakdown | null> => {
        const worker = state.workers.find(w => w.id === workerId);
        if (!worker) return null;
        const attData = state.attendanceRecords.filter(a => a.workerId === workerId);
        let totalAttendanceEarnings = 0;
        const attendanceContributions: PaverAttendanceContribution[] = attData.map(record => {
            const isPresent = ['Present', 'Load', 'Production', 'Loading', 'Unloading', 'Loading & Unloading', 'Crane'].includes(record.status);
            const days = isPresent ? 1 : record.status === 'Half Day' ? 0.5 : 0;
            const wage = worker.salaryMode === 'REGULAR' ? (worker.dailyWage || 0) : 0;
            const earn = days * wage;
            if (worker.salaryMode === 'REGULAR') totalAttendanceEarnings += earn;
            return { date: record.date, status: record.status, daysCounted: days, dailyWage: wage, amount: earn, notes: record.notes };
        });
        let totalProductionSalary = 0;
        const productionContributions: PaverProductionContribution[] = state.productionRuns.filter(run => (run.assignedWorkers || []).some((aw: any) => aw.worker_id === workerId)).map(run => {
            let amount = 0;
            if (worker.salaryMode === 'PIECE_RATE') { const total = (run.assignedWorkers || []).length; amount = total > 0 ? ((run.unitsProduced || run.bricksProduced || 0) * (worker.pieceRate || 0)) / total : 0; }
            totalProductionSalary += amount;
            return { date: run.date, batchId: run.id.toString().slice(0, 8), unitsProduced: run.unitsProduced || run.bricksProduced || 0, ratePerUnit: worker.pieceRate || 0, unitType: 'Block', amount };
        });
        let totalSalesSalary = 0;
        const salesContributions: PaverSalesContribution[] = state.sales.filter(sale => sale.labourType !== 'Nil' && ((sale.assignedWorkers || []).some((aw: any) => aw.worker_id === workerId) || sale.driverId === workerId)).map(sale => {
            const total = (sale.assignedWorkers || []).length + (sale.driverId ? 1 : 0);
            const amount = total > 0 ? ((sale.unitsSold || 0) * (sale.pieceRate || 0)) / total : 0;
            totalSalesSalary += amount;
            return { date: sale.date, saleRef: sale.billNo, workType: sale.labourType as PaverLabourType, unitsInSale: sale.unitsSold || 0, ratePerUnit: sale.pieceRate || 0, amount };
        });
        const totalPotentialGrossEarnings = totalAttendanceEarnings + totalProductionSalary + totalSalesSalary;
        const salaryHistory = state.salaryRecords.filter(s => s.worker_id === workerId);
        const totalGrossAlreadyPaid = salaryHistory.reduce((sum, rec) => sum + rec.gross_salary, 0);
        const currentUnpaidGrossEarnings = Math.max(0, totalPotentialGrossEarnings - totalGrossAlreadyPaid);
        const advanceBalance = await getWorkerAdvanceBalance(workerId);
        return { worker, group: null, totalAttendanceEarnings, attendanceContributions, totalProductionSalary, productionContributions, totalSalesSalary, salesContributions, totalPotentialGrossEarnings, currentUnpaidGrossEarnings, advanceBalance, netPayable: currentUnpaidGrossEarnings - advanceBalance, lastPaymentDate: salaryHistory[0]?.date || null, salaryPaymentHistory: salaryHistory };
    }, [state.workers, state.attendanceRecords, state.productionRuns, state.sales, state.salaryRecords, getWorkerAdvanceBalance]);

    const addSalaryRecord = useCallback(async (record: Omit<PaverSalaryRecord, 'id' | 'workers'>) => {
        try {
            const { data, error } = await db().from('salary_records').insert({ worker_id: record.worker_id, date: record.date, gross_salary: record.gross_salary, salary: record.salary, advance_deducted: record.advance_deducted || 0 }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, salaryRecords: [...prev.salaryRecords, { id: data.id, worker_id: data.worker_id, date: data.date, gross_salary: Number(data.gross_salary), salary: Number(data.salary), advance_deducted: Number(data.advance_deducted || 0) }] }));
            toast('Payout recorded!', 'success');
        } catch (error: any) { toast('Failed to record payout', 'error'); }
    }, []);

    const getSalaryRecordsByDate = useCallback(async (date: string) => state.salaryRecords.filter(sr => sr.date === date), [state.salaryRecords]);
    const updateSalaryRecordLocal = useCallback(async (id: string, updates: Partial<PaverSalaryRecord>) => {
        try {
            const dbU: any = {};
            if (updates.gross_salary !== undefined) dbU.gross_salary = updates.gross_salary;
            if (updates.salary !== undefined) dbU.salary = updates.salary;
            if (updates.advance_deducted !== undefined) dbU.advance_deducted = updates.advance_deducted;
            if (Object.keys(dbU).length > 0) { const { error } = await db().from('salary_records').update(dbU).eq('id', id); if (error) throw error; }
            setState(prev => ({ ...prev, salaryRecords: prev.salaryRecords.map(sr => sr.id === id ? { ...sr, ...updates } : sr) }));
        } catch (error: any) { toast('Failed to update salary record', 'error'); }
    }, []);
    const deleteSalaryRecordLocal = useCallback(async (id: string) => {
        try { const { error } = await db().from('salary_records').delete().eq('id', id); if (error) throw error; setState(prev => ({ ...prev, salaryRecords: prev.salaryRecords.filter(sr => sr.id !== id) })); return true; } catch { toast('Failed to delete salary record', 'error'); return false; }
    }, []);

    // ==================== ATTENDANCE ====================
    const upsertAttendanceRecord = useCallback(async (r: Partial<PaverAttendanceRecord> & { date: string; workerId: string; source: PaverAttendanceSource }) => {
        try {
            setState(prev => {
                const existing = prev.attendanceRecords.find(ar => ar.date === r.date && ar.workerId === r.workerId);
                if (existing) {
                    db().from('attendance_records').update({ status: r.status || existing.status, ot_hours: r.otHours ?? existing.otHours ?? 0, notes: r.notes ?? existing.notes, source: r.source, source_ref_id: r.sourceRefId || null }).eq('id', existing.id);
                    return { ...prev, attendanceRecords: prev.attendanceRecords.map(ar => ar.id === existing.id ? { ...existing, ...r, id: existing.id } : ar) };
                } else {
                    const tempId = crypto.randomUUID();
                    db().from('attendance_records').insert({ worker_id: r.workerId, date: r.date, status: r.status || 'Present', source: r.source, source_ref_id: r.sourceRefId || null, notes: r.notes || null, ot_hours: r.otHours || 0 }).select().single().then(({ data }) => { if (data) setState(p => ({ ...p, attendanceRecords: p.attendanceRecords.map(ar => ar.id === tempId ? { ...ar, id: data.id } : ar) })); });
                    return { ...prev, attendanceRecords: [...prev.attendanceRecords, { id: tempId, ...r, status: r.status || 'Present' } as PaverAttendanceRecord] };
                }
            });
        } catch (error: any) { toast(error?.message || 'Failed to update attendance', 'error'); }
    }, []);

    const deleteAttendanceRecords = useCallback(async (ids: string[]) => {
        try { const { error } = await db().from('attendance_records').delete().in('id', ids); if (error) throw error; setState(prev => ({ ...prev, attendanceRecords: prev.attendanceRecords.filter(ar => !ids.includes(ar.id)) })); } catch (error: any) { toast('Failed to delete attendance records', 'error'); }
    }, []);

    // ==================== PURCHASE METHODS (in-memory, no DB table for paver purchases) ====================
    const addPurchase = useCallback(async (p: Omit<PaverPurchase, 'id' | 'payments' | 'paymentStatus'>) => {
        const newP: PaverPurchase = { ...p, id: crypto.randomUUID(), payments: [], paymentStatus: 'Unpaid' };
        setState(prev => ({ ...prev, purchases: [...prev.purchases, newP] }));
        toast('Purchase added!', 'success'); return true;
    }, []);
    const updatePurchase = useCallback(async (p: PaverPurchase) => { setState(prev => ({ ...prev, purchases: prev.purchases.map(pur => pur.id === p.id ? p : pur) })); return true; }, []);
    const deletePurchases = useCallback(async (ids: string[]) => { setState(prev => ({ ...prev, purchases: prev.purchases.filter(p => !ids.includes(p.id)) })); }, []);

    // ==================== PRODUCTION METHODS ====================
    const addProductionRun = useCallback(async (run: Omit<PaverProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>, materialLedgers: PaverMaterialLedgers) => {
        try {
            let totalMaterialCost = 0;
            state.materials.forEach(mat => { totalMaterialCost += (run.recipeUsed[mat] || 0) * (run.unitsProduced || run.bricksProduced || 0) * (materialLedgers[mat]?.avgCost || 0); });
            const qty = run.unitsProduced || run.bricksProduced || 0;
            const { data, error } = await db().from('paver_production_runs').insert({ date: run.date, paver_type: 'Standard', quantity_produced: qty, total_material_cost: totalMaterialCost, assigned_workers: run.assignedWorkers || [] }).select().single();
            if (error) throw error;
            const newRun: PaverProductionRun = { id: data.id, date: data.date, unitsProduced: data.quantity_produced, bricksProduced: data.quantity_produced, totalMaterialCost: Number(data.total_material_cost), assignedWorkers: data.assigned_workers || [], recipeUsed: run.recipeUsed, materialConsumption: {} };
            // Attendance
            let newAtts: PaverAttendanceRecord[] = [];
            if (run.assignedWorkers && run.assignedWorkers.length > 0) {
                const inserts = run.assignedWorkers.map(aw => ({ worker_id: aw.worker_id, date: run.date, status: 'Present', ot_hours: 0, notes: '', source: 'Production', source_ref_id: data.id }));
                const { data: attData } = await db().from('attendance_records').insert(inserts).select();
                if (attData) newAtts = attData.map((ar: any) => ({ id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status, otHours: 0, notes: '', source: ar.source as PaverAttendanceSource, sourceRefId: ar.source_ref_id }));
            }
            setState(prev => ({ ...prev, productionRuns: [...prev.productionRuns, newRun], attendanceRecords: [...prev.attendanceRecords, ...newAtts] }));
        } catch (error: any) { toast('Failed to add production run', 'error'); }
    }, [state.materials]);

    const updateProductionRun = useCallback(async (run: Pick<PaverProductionRun, 'id' | 'date' | 'unitsProduced' | 'recipeUsed'>, materialLedgers: PaverMaterialLedgers, assignedWorkers?: PaverAssignedWorker[]) => {
        try {
            let totalMaterialCost = 0;
            state.materials.forEach(mat => { totalMaterialCost += (run.recipeUsed[mat] || 0) * (run.unitsProduced || 0) * (materialLedgers[mat]?.avgCost || 0); });
            const { error } = await db().from('paver_production_runs').update({ date: run.date, quantity_produced: run.unitsProduced, total_material_cost: totalMaterialCost, assigned_workers: assignedWorkers || [] }).eq('id', run.id);
            if (error) throw error;
            if (assignedWorkers) {
                await db().from('attendance_records').delete().eq('source_ref_id', run.id);
                const inserts = assignedWorkers.map(aw => ({ worker_id: aw.worker_id, date: run.date, status: 'Present', ot_hours: 0, notes: '', source: 'Production', source_ref_id: run.id }));
                const { data: attData } = await db().from('attendance_records').insert(inserts).select();
                const newAtts: PaverAttendanceRecord[] = (attData || []).map((ar: any) => ({ id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status, otHours: 0, notes: '', source: ar.source as PaverAttendanceSource, sourceRefId: ar.source_ref_id }));
                setState(prev => ({ ...prev, productionRuns: prev.productionRuns.map(pr => pr.id === run.id ? { ...pr, ...run, totalMaterialCost, assignedWorkers } : pr), attendanceRecords: [...prev.attendanceRecords.filter(ar => ar.sourceRefId !== run.id), ...newAtts] }));
            } else {
                setState(prev => ({ ...prev, productionRuns: prev.productionRuns.map(pr => pr.id === run.id ? { ...pr, ...run, totalMaterialCost } : pr) }));
            }
        } catch (error: any) { toast('Failed to update production run', 'error'); }
    }, [state.materials]);

    const deleteProductionRuns = useCallback(async (ids: string[]) => {
        try { const { error } = await db().from('paver_production_runs').delete().in('id', ids); if (error) throw error; setState(prev => ({ ...prev, productionRuns: prev.productionRuns.filter(pr => !ids.includes(pr.id)) })); } catch (error: any) { toast('Failed to delete production runs', 'error'); }
    }, []);

    // ==================== SALE METHODS (in-memory, no paver sales table) ====================
    const addSale = useCallback(async (s: any) => { setState(prev => ({ ...prev, sales: [...prev.sales, { ...s, id: crypto.randomUUID(), paymentStatus: 'Unpaid' as PaymentStatus, payments: [] }] })); toast('Sale added!', 'success'); }, []);
    const updateSale = useCallback(async (s: PaverSale) => { setState(prev => ({ ...prev, sales: prev.sales.map(sale => sale.id === s.id ? s : sale) })); }, []);
    const deleteSales = useCallback(async (ids: string[]) => { setState(prev => ({ ...prev, sales: prev.sales.filter(s => !ids.includes(s.id)) })); }, []);

    // ==================== EXPENSE METHODS (in-memory, no paver expenses table) ====================
    const addExpense = useCallback(async (e: Omit<PaverExpense, 'id'>) => { setState(prev => ({ ...prev, expenses: [...prev.expenses, { ...e, id: crypto.randomUUID() }] })); }, []);
    const updateExpense = useCallback(async (e: PaverExpense) => { setState(prev => ({ ...prev, expenses: prev.expenses.map(exp => exp.id === e.id ? e : exp) })); }, []);
    const deleteExpenses = useCallback(async (ids: string[]) => { setState(prev => ({ ...prev, expenses: prev.expenses.filter(e => !ids.includes(e.id)) })); }, []);

    // ==================== VENDOR STUBS ====================
    const addVendor = useCallback(async () => { toast('⚠️ Vendors are managed globally in General (All) tab', 'info'); }, []);
    const updateVendor = useCallback(async () => { toast('⚠️ Vendors are managed globally in General (All) tab', 'info'); }, []);
    const deleteVendors = useCallback(async () => { toast('⚠️ Vendors are managed globally in General (All) tab', 'info'); }, []);

    // ==================== PAYMENT METHODS (in-memory) ====================
    const addPaymentToPurchase = useCallback(async (pId: string, pay: Omit<PaverPurchasePayment, 'id' | 'purchaseId'>) => {
        const newPay: PaverPurchasePayment = { ...pay, id: crypto.randomUUID(), purchaseId: pId };
        setState(prev => ({ ...prev, purchases: prev.purchases.map(p => { if (p.id === pId) { const payments = [...(p.payments || []), newPay]; const total = payments.reduce((s, pm) => s + pm.amount, 0); let status: PaymentStatus = 'Unpaid'; if (total >= p.amount - 0.01) status = 'Paid'; else if (total > 0) status = 'Partially Paid'; return { ...p, payments, paymentStatus: status }; } return p; }) }));
        return true;
    }, []);
    const deletePaymentFromPurchase = useCallback(async (pId: string, id: string) => {
        setState(prev => ({ ...prev, purchases: prev.purchases.map(p => { if (p.id === pId) { const payments = (p.payments || []).filter(pm => pm.id !== id); const total = payments.reduce((s, pm) => s + pm.amount, 0); let status: PaymentStatus = 'Unpaid'; if (total >= p.amount - 0.01) status = 'Paid'; else if (total > 0) status = 'Partially Paid'; return { ...p, payments, paymentStatus: status }; } return p; }) }));
        return true;
    }, []);
    const addPaymentToSale = useCallback(async (sId: string, pay: Omit<PaverPayment, 'id'>) => {
        const newPay: PaverPayment = { ...pay, id: crypto.randomUUID() };
        setState(prev => ({ ...prev, sales: prev.sales.map(s => { if (s.id === sId) { const payments = [...(s.payments || []), newPay]; const total = payments.reduce((sm, p) => sm + p.amount, 0); let status: PaymentStatus = 'Unpaid'; if (total >= s.amount - 0.01) status = 'Paid'; else if (total > 0) status = 'Partially Paid'; return { ...s, payments, paymentStatus: status }; } return s; }) }));
    }, []);
    const deletePaymentFromSale = useCallback(async (sId: string, id: string) => {
        setState(prev => ({ ...prev, sales: prev.sales.map(s => { if (s.id === sId) { const payments = (s.payments || []).filter(p => p.id !== id); const total = payments.reduce((sm, p) => sm + p.amount, 0); let status: PaymentStatus = 'Unpaid'; if (total >= s.amount - 0.01) status = 'Paid'; else if (total > 0) status = 'Partially Paid'; return { ...s, payments, paymentStatus: status }; } return s; }) }));
    }, []);

    // ==================== VEHICLE METHODS ====================
    const addVehicle = useCallback(async (v: Omit<PaverVehicle, 'id'>) => {
        try { const { data, error } = await db().from('vehicles').insert({ vehicle_number: v.vehicleNumber, vehicle_type: v.vehicleType || null, owner_name: v.ownerName || null }).select().single(); if (error) throw error; setState(prev => ({ ...prev, vehicles: [...prev.vehicles, { id: data.id, vehicleNumber: data.vehicle_number, vehicleType: data.vehicle_type, ownerName: data.owner_name }] })); } catch (error: any) { toast('Failed to add vehicle', 'error'); }
    }, []);
    const updateVehicle = useCallback(async (v: PaverVehicle) => {
        try { const { error } = await db().from('vehicles').update({ vehicle_number: v.vehicleNumber, vehicle_type: v.vehicleType || null, owner_name: v.ownerName || null }).eq('id', v.id); if (error) throw error; setState(prev => ({ ...prev, vehicles: prev.vehicles.map(vehicle => vehicle.id === v.id ? v : vehicle) })); } catch (error: any) { toast('Failed to update vehicle', 'error'); }
    }, []);
    const deleteVehicles = useCallback(async (ids: string[]) => {
        try { const { error } = await db().from('vehicles').delete().in('id', ids); if (error) throw error; setState(prev => ({ ...prev, vehicles: prev.vehicles.filter(v => !ids.includes(v.id)) })); } catch (error: any) { toast('Failed to delete vehicles', 'error'); }
    }, []);

    // ==================== VENDOR PAYMENT METHODS ====================
    const addVendorPayment = useCallback(async (p: Omit<PaverVendorPayment, 'id'>) => {
        try { const { data, error } = await db().from('vendor_payments').insert({ vendor_id: p.vendorId, date: p.date, amount: p.amount, mode: p.mode, notes: p.notes || null }).select().single(); if (error) throw error; setState(prev => ({ ...prev, vendorPayments: [...prev.vendorPayments, { id: data.id, vendorId: data.vendor_id, date: data.date, amount: Number(data.amount), mode: data.mode, notes: data.notes }] })); } catch (error: any) { toast('Failed to add vendor payment', 'error'); }
    }, []);
    const deleteVendorPayments = useCallback(async (ids: string[]) => {
        try { const { error } = await db().from('vendor_payments').delete().in('id', ids); if (error) throw error; setState(prev => ({ ...prev, vendorPayments: prev.vendorPayments.filter(vp => !ids.includes(vp.id)) })); } catch (error: any) { toast('Failed to delete vendor payments', 'error'); }
    }, []);

    // ==================== SETTINGS ====================
    const updateRecipe = useCallback(async (material: PaverMaterial, value: number) => {
        setState(prev => ({ ...prev, recipe: { ...prev.recipe, [material]: value } }));
    }, []);
    const updateOpeningStock = useCallback(async (material: PaverMaterial, quantity: number, price: number) => {
        try {
            const matId = paverMaterialNameToId.current[material];
            if (matId) await db().from('paver_materials').update({ opening_quantity: quantity, opening_rate: price }).eq('id', matId);
            setState(prev => ({ ...prev, openingStock: { ...prev.openingStock, [material]: { quantity, price } } }));
        } catch (error: any) { toast('Failed to update opening stock', 'error'); }
    }, []);
    const updateOpeningUnitStock = useCallback(async (q: number, v: number) => {
        setState(prev => ({ ...prev, settings: { ...prev.settings, openingUnitStock: q, openingUnitValue: v } }));
    }, []);
    const updateCompanyProfile = useCallback(async (p: Partial<PaverCompanyProfile>) => {
        setState(prev => ({ ...prev, settings: { ...prev.settings, companyProfile: { ...prev.settings.companyProfile, ...p } } }));
        return true;
    }, []);

    const saveInvoice = useCallback(async (_inv: PaverInvoiceDetails, _sId: string) => { return null; }, []);

    // ==================== STUBS ====================
    const addMaterial = useCallback((material: string) => {
        setState(prev => ({ ...prev, materials: [...prev.materials, material], recipe: { ...prev.recipe, [material]: 0 }, openingStock: { ...prev.openingStock, [material]: { quantity: 0, price: 0 } } }));
    }, []);
    const updateMaterial = useCallback((oldM: string, newM: string) => {
        setState(prev => { const mats = prev.materials.map(m => m === oldM ? newM : m); const r = { ...prev.recipe }; r[newM] = r[oldM] || 0; delete r[oldM]; const os = { ...prev.openingStock }; os[newM] = os[oldM] || { quantity: 0, price: 0 }; delete os[oldM]; return { ...prev, materials: mats, recipe: r, openingStock: os }; });
    }, []);
    const deleteMaterial = useCallback((material: string) => {
        setState(prev => { const r = { ...prev.recipe }; delete r[material]; const os = { ...prev.openingStock }; delete os[material]; return { ...prev, materials: prev.materials.filter(m => m !== material), recipe: r, openingStock: os }; });
    }, []);

    return {
        state, setState, updateRecipe, updateOpeningStock,
        updateOpeningUnitStock, updateOpeningBrickStock: updateOpeningUnitStock,
        updateCompanyProfile,
        addPurchase, updatePurchase, deletePurchases,
        addProductionRun, updateProductionRun, deleteProductionRuns,
        addSale, updateSale, deleteSales,
        addMultipleSales: () => ({ imported: 0, skipped: 0 }),
        addExpense, updateExpense, deleteExpenses,
        addVendor, updateVendor, deleteVendors,
        addWorkerGroup, updateWorkerGroup, assignWorkersToGroup, deleteWorkerGroups,
        addWorker, updateWorker, deleteWorkers,
        addWorkerAdvance, getWorkerAdvances, getWorkerAdvanceBalance, getWorkerSalaryDetails,
        upsertAttendanceRecord, deleteAttendanceRecords,
        addVendorPayment, deleteVendorPayments,
        addPaymentToPurchase, deletePaymentFromPurchase,
        addPaymentToSale, deletePaymentFromSale,
        markSaleAsPaid: async () => {}, markSaleAsUnpaid: async () => {},
        addSalaryRecord, getSalaryRecordsByDate, getSalaryRecordsForWorker,
        updateSalaryRecordLocal, deleteSalaryRecordLocal,
        clearData: () => {}, loadSeedData: () => {},
        addVehicle, updateVehicle, deleteVehicles,
        addCustomExpenseCategory: () => {}, updateCustomExpenseCategory: () => {}, deleteExpenseCategory: () => {},
        addMaterial, updateMaterial, deleteMaterial,
        addMultiplePurchases: () => ({ imported: 0, skipped: 0 }),
        addMultipleProductionRuns: () => ({ imported: 0, skipped: 0 }),
        addMultipleExpenses: () => ({ imported: 0, skipped: 0 }),
        addMultipleVendors: () => ({ imported: 0, skipped: 0 }),
        importUnifiedStockRegister: async () => ({ sales: 0, production: 0, openingUpdated: false }),
        saveInvoice, getInvoicesForSale: async () => [], logInvoiceAction: () => {},
        undoStack: [], undoLastAction: () => {}, canUndo: false, redoStack: [], redoLastAction: () => {}, canRedo: false
    };
};
