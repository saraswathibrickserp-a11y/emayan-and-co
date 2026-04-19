import { useState, useEffect, useCallback, useRef } from 'react';
import {
    AppState, Material, Purchase, ProductionRun, Sale, Expense,
    MaterialLedgers, AppStateHook, Vendor, Payment, PaymentStatus,
    UndoableAction, VendorPayment, Worker, WorkerGroup, AttendanceRecord,
    AttendanceStatus, Recipe, CompanyProfile, PurchasePayment,
    InvoiceDetails, Invoice, SalaryRecord, SalaryMode, WorkerStatus, WorkerAdvance,
    AssignedWorker, LabourType, WorkerSalaryBreakdown, ProductionContribution, SalesContribution, AttendanceContribution, ActivityLogEntry, AttendanceSource, Vehicle
} from '../types';
import { INITIAL_COMPANY_PROFILE, INITIAL_RECIPE } from '../constants';
import { toast } from '../utils/toast';
import { db } from '../utils/supabaseHelpers';

const EMPTY_STATE: AppState = {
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
        companyProfile: INITIAL_COMPANY_PROFILE,
        openingBrickStock: 0,
        openingBrickValue: 0,
    },
};

export const useAppState = (): AppStateHook => {
    const [state, setState] = useState<AppState>(EMPTY_STATE);
    const materialNameToId = useRef<Record<string, number>>({});
    const materialIdToName = useRef<Record<number, string>>({});
    const activeRecipeId = useRef<number | null>(null);

    // ==================== LOAD FROM SUPABASE ====================
    useEffect(() => { loadFromSupabase(); }, []);

    async function loadFromSupabase() {
        try {
            const s = db();
            const [
                materialsRes, purchasesRes, purchasePaymentsRes, productionRes,
                salesRes, salePaymentsRes, expensesRes, vendorsRes,
                vendorPaymentsRes, workersRes, workerGroupsRes, workerAdvancesRes,
                attendanceRes, salaryRes, activityRes, vehiclesRes,
                settingsRes, recipeIngredientsRes, openingStockRes, invoicesRes,
            ] = await Promise.all([
                s.from('materials').select('*').order('id'),
                s.from('purchases').select('*').order('date', { ascending: false }),
                s.from('purchase_payments').select('*'),
                s.from('production_runs').select('*').order('date', { ascending: false }),
                s.from('sales').select('*').order('date', { ascending: false }),
                s.from('sale_payments').select('*'),
                s.from('expenses').select('*').order('date', { ascending: false }),
                s.from('vendors').select('*').order('vendor_name'),
                s.from('vendor_payments').select('*'),
                s.from('workers').select('*').order('name'),
                s.from('worker_groups').select('*').order('group_name'),
                s.from('worker_advances').select('*'),
                s.from('attendance_records').select('*'),
                s.from('salary_records').select('*'),
                s.from('activity_log').select('*').order('timestamp', { ascending: false }).limit(100),
                s.from('vehicles').select('*'),
                s.from('settings').select('*').eq('id', 1),
                s.from('recipe_ingredients').select('*, materials(name)'),
                s.from('opening_stock').select('*, materials(name)'),
                s.from('invoices').select('*'),
            ]);

            // Also fetch active recipe
            const recipesRes = await s.from('recipes').select('*').eq('is_active', true).limit(1);
            const activeRecipeRow = recipesRes.data?.[0] || null;

            // Build material mappings
            const materials = materialsRes.data || [];
            const nameToId: Record<string, number> = {};
            const idToName: Record<number, string> = {};
            materials.forEach(m => { nameToId[m.name] = m.id; idToName[m.id] = m.name; });
            materialNameToId.current = nameToId;
            materialIdToName.current = idToName;

            if (activeRecipeRow) activeRecipeId.current = activeRecipeRow.id;

            // Build recipe from recipe_ingredients
            const recipe: Record<string, number> = {};
            if (recipeIngredientsRes.data && activeRecipeRow) {
                recipeIngredientsRes.data
                    .filter((ri: any) => ri.recipe_id === activeRecipeRow.id)
                    .forEach((ri: any) => {
                        const name = ri.materials?.name || idToName[ri.material_id];
                        if (name) recipe[name] = ri.quantity;
                    });
            }
            // Fill in missing materials with 0
            materials.forEach(m => { if (!(m.name in recipe)) recipe[m.name] = 0; });

            // Build opening stock
            const openingStock: Record<string, { quantity: number; price: number }> = {};
            if (openingStockRes.data) {
                openingStockRes.data.forEach((os: any) => {
                    const name = os.materials?.name || idToName[os.material_id];
                    if (name) openingStock[name] = { quantity: Number(os.quantity), price: Number(os.price) };
                });
            }
            materials.forEach(m => { if (!(m.name in openingStock)) openingStock[m.name] = { quantity: 0, price: 0 }; });

            // Group purchase payments
            const ppMap: Record<string, PurchasePayment[]> = {};
            (purchasePaymentsRes.data || []).forEach((pp: any) => {
                if (!ppMap[pp.purchase_id]) ppMap[pp.purchase_id] = [];
                ppMap[pp.purchase_id].push({ id: pp.id, purchaseId: pp.purchase_id, date: pp.date, amount: Number(pp.amount), mode: pp.mode, notes: pp.notes });
            });

            // Build purchases
            const purchases: Purchase[] = (purchasesRes.data || []).map((p: any) => {
                const payments = ppMap[p.id] || [];
                const totalPaid = payments.reduce((sum, pm) => sum + pm.amount, 0);
                let paymentStatus: PaymentStatus = 'Unpaid';
                if (totalPaid >= Number(p.amount) - 0.01) paymentStatus = 'Paid';
                else if (totalPaid > 0) paymentStatus = 'Partially Paid';
                return { id: p.id, date: p.date, material: idToName[p.material_id] || '', quantity: Number(p.quantity), amount: Number(p.amount), vendorId: p.vendor_id || undefined, paymentStatus, payments };
            });

            // Group sale payments
            const spMap: Record<string, Payment[]> = {};
            (salePaymentsRes.data || []).forEach((sp: any) => {
                if (!spMap[sp.sale_id]) spMap[sp.sale_id] = [];
                spMap[sp.sale_id].push({ id: sp.id, date: sp.date, amount: Number(sp.amount), mode: sp.mode, notes: sp.notes });
            });

            // Build sales
            const sales: Sale[] = (salesRes.data || []).map((s: any) => {
                const payments = spMap[s.id] || [];
                const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
                let paymentStatus: PaymentStatus = 'Unpaid';
                if (totalPaid >= Number(s.amount) - 0.01) paymentStatus = 'Paid';
                else if (totalPaid > 0) paymentStatus = 'Partially Paid';
                return {
                    id: s.id, date: s.date, billNo: s.bill_no, particulars: s.particulars,
                    bricksSold: s.bricks_sold, pricePerBrick: s.price_per_brick != null ? Number(s.price_per_brick) : undefined,
                    amount: Number(s.amount), previousBalance: Number(s.previous_balance || 0),
                    labourType: s.labour_type || 'Nil', pieceRate: Number(s.piece_rate || 0),
                    assignedWorkers: s.assigned_workers || [], invoice: s.invoice,
                    vehicleId: s.vehicle_id || undefined, driverId: s.driver_id || undefined,
                    paymentStatus, payments,
                };
            });

            const expenses: Expense[] = (expensesRes.data || []).map((e: any) => ({
                id: e.id, date: e.date, title: e.title, category: e.category,
                amount: Number(e.amount), notes: e.notes, damagedBricks: e.damaged_bricks,
            }));

            const vendors: Vendor[] = (vendorsRes.data || []).map((v: any) => ({
                id: v.id, name: v.vendor_name, contactPerson: v.contact_person, phone: v.phone_number,
                email: v.email, address: v.address, paymentTerms: v.payment_terms,
                openingBalance: Number(v.opening_balance || 0),
            }));

            const vendorPayments: VendorPayment[] = (vendorPaymentsRes.data || []).map((vp: any) => ({
                id: vp.id, vendorId: vp.vendor_id, date: vp.date, amount: Number(vp.amount), mode: vp.mode, notes: vp.notes,
            }));

            const workers: Worker[] = (workersRes.data || []).map((w: any) => ({
                id: w.id, workerId: w.worker_id, name: w.name, mobile: w.mobile, address: w.address,
                designation: w.designation, groupId: w.group_id || undefined, joiningDate: w.joining_date,
                status: w.status || 'ACTIVE', openingAdvance: Number(w.opening_advance || 0),
                salaryMode: w.salary_mode || 'REGULAR', dailyWage: Number(w.daily_wage || 0),
                pieceRate: Number(w.piece_rate || 0), createdAt: w.created_at,
            }));

            const workerGroups: WorkerGroup[] = (workerGroupsRes.data || []).map((wg: any) => ({
                id: wg.id, groupName: wg.group_name, salaryMode: wg.salary_mode || 'REGULAR',
                dailyWage: Number(wg.daily_wage || 0), pieceRate: Number(wg.piece_rate || 0),
                pieceUnit: wg.piece_unit, createdAt: wg.created_at,
            }));

            const workerAdvances: WorkerAdvance[] = (workerAdvancesRes.data || []).map((wa: any) => ({
                id: wa.id, workerId: wa.worker_id, date: wa.date, amount: Number(wa.amount), notes: wa.notes,
            }));

            const attendanceRecords: AttendanceRecord[] = (attendanceRes.data || []).map((ar: any) => ({
                id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status,
                otHours: Number(ar.ot_hours || 0), notes: ar.notes, source: ar.source, sourceRefId: ar.source_ref_id,
            }));

            const salaryRecords: SalaryRecord[] = (salaryRes.data || []).map((sr: any) => ({
                id: sr.id, worker_id: sr.worker_id, date: sr.date,
                gross_salary: Number(sr.gross_salary), salary: Number(sr.salary),
                advance_deducted: Number(sr.advance_deducted || 0),
            }));

            const activityLog: ActivityLogEntry[] = (activityRes.data || []).map((al: any) => ({
                id: al.id, timestamp: al.timestamp, type: al.type, description: al.description, details: al.details || {},
            }));

            const vehicles: Vehicle[] = (vehiclesRes.data || []).map((v: any) => ({
                id: v.id, vehicleNumber: v.vehicle_number, vehicleType: v.vehicle_type, ownerName: v.owner_name,
            }));

            const productionRuns: ProductionRun[] = (productionRes.data || []).map((pr: any) => ({
                id: pr.id, date: pr.date, bricksProduced: pr.bricks_produced,
                totalMaterialCost: Number(pr.total_material_cost), assignedWorkers: pr.assigned_workers || [],
                recipeUsed: recipe, materialConsumption: {},
            }));

            const settingsRow = (settingsRes.data || [])[0];
            const settings = {
                companyProfile: settingsRow?.company_profile || INITIAL_COMPANY_PROFILE,
                openingBrickStock: Number(settingsRow?.opening_brick_stock || 0),
                openingBrickValue: Number(settingsRow?.opening_brick_value || 0),
            };

            setState({
                materials: materials.map(m => m.name), recipe, openingStock,
                purchases, productionRuns, sales, expenses, vendors, vendorPayments,
                workers, workerGroups, workerAdvances, attendanceRecords, salaryRecords,
                activityLog, customExpenseCategories: [], deletedDefaultCategories: [],
                vehicles, settings,
            });
        } catch (error: any) {
            console.error('[useAppState] Failed to load from Supabase:', error);
            toast('Failed to load data from database', 'error');
        }
    }

    // ==================== ACTIVITY LOG ====================
    const logActivity = useCallback((type: ActivityLogEntry['type'], description: string, details: any = {}) => {
        const entry = { type, description, details: details || {}, timestamp: new Date().toISOString() };
        db().from('activity_log').insert(entry).then(({ error }) => {
            if (error) console.error('[logActivity]', error);
        });
        setState(prev => ({
            ...prev,
            activityLog: [{ id: crypto.randomUUID(), ...entry }, ...(prev.activityLog || []).slice(0, 99)]
        }));
    }, []);

    // ==================== WORKER GROUP METHODS ====================
    const addWorkerGroup = useCallback(async (g: Omit<WorkerGroup, 'id' | 'createdAt'>) => {
        try {
            const { data, error } = await db().from('worker_groups').insert({
                group_name: g.groupName, salary_mode: g.salaryMode,
                daily_wage: g.dailyWage || 0, piece_rate: g.pieceRate || 0, piece_unit: g.pieceUnit || null,
            }).select().single();
            if (error) throw error;
            const newGroup: WorkerGroup = {
                id: data.id, groupName: data.group_name, salaryMode: data.salary_mode,
                dailyWage: Number(data.daily_wage || 0), pieceRate: Number(data.piece_rate || 0),
                pieceUnit: data.piece_unit, createdAt: data.created_at,
            };
            setState(prev => ({ ...prev, workerGroups: [...prev.workerGroups, newGroup] }));
            toast('Worker group created!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to create worker group', 'error'); }
    }, []);

    const updateWorkerGroup = useCallback(async (g: WorkerGroup) => {
        try {
            const { error } = await db().from('worker_groups').update({
                group_name: g.groupName, salary_mode: g.salaryMode,
                daily_wage: g.dailyWage || 0, piece_rate: g.pieceRate || 0, piece_unit: g.pieceUnit || null,
            }).eq('id', g.id);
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
            // Unassign workers from this group
            await db().from('workers').update({ group_id: null }).eq('group_id', groupId);
            // Assign selected workers
            if (workerIds.length > 0) {
                await db().from('workers').update({ group_id: groupId }).in('id', workerIds);
            }
            setState(prev => ({
                ...prev,
                workers: prev.workers.map(w => {
                    if (workerIds.includes(w.id)) return { ...w, groupId };
                    if (w.groupId === groupId && !workerIds.includes(w.id)) return { ...w, groupId: undefined };
                    return w;
                })
            }));
        } catch (error: any) { toast('Failed to assign workers', 'error'); }
    }, []);

    // ==================== WORKER METHODS ====================
    const addWorker = useCallback(async (w: Omit<Worker, 'id' | 'workerId' | 'createdAt'>) => {
        try {
            const workerId = `W-${Date.now().toString().slice(-4)}`;
            const { data, error } = await db().from('workers').insert({
                worker_id: workerId, name: w.name, mobile: w.mobile || null, address: w.address || null,
                designation: w.designation || null, group_id: w.groupId || null, joining_date: w.joiningDate,
                status: w.status || 'ACTIVE', opening_advance: w.openingAdvance || 0,
                salary_mode: w.salaryMode || 'REGULAR', daily_wage: w.dailyWage || 0, piece_rate: w.pieceRate || 0,
            }).select().single();
            if (error) throw error;
            const newWorker: Worker = {
                id: data.id, workerId: data.worker_id, name: data.name, mobile: data.mobile,
                address: data.address, designation: data.designation, groupId: data.group_id || undefined,
                joiningDate: data.joining_date, status: data.status || 'ACTIVE',
                openingAdvance: Number(data.opening_advance || 0), salaryMode: data.salary_mode || 'REGULAR',
                dailyWage: Number(data.daily_wage || 0), pieceRate: Number(data.piece_rate || 0), createdAt: data.created_at,
            };
            setState(prev => ({ ...prev, workers: [...prev.workers, newWorker] }));
            toast('Worker added!', 'success');
            return 'OK';
        } catch (error: any) { toast(error?.message || 'Failed to add worker', 'error'); return ''; }
    }, []);

    const updateWorker = useCallback(async (w: Worker) => {
        try {
            const { error } = await db().from('workers').update({
                name: w.name, mobile: w.mobile || null, address: w.address || null,
                designation: w.designation || null, group_id: w.groupId || null,
                status: w.status, salary_mode: w.salaryMode, daily_wage: w.dailyWage, piece_rate: w.pieceRate,
            }).eq('id', w.id);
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

    // ==================== WORKER ADVANCE METHODS ====================
    const addWorkerAdvance = useCallback(async (advance: Omit<WorkerAdvance, 'id'>) => {
        try {
            const { data, error } = await db().from('worker_advances').insert({
                worker_id: advance.workerId, amount: advance.amount, date: advance.date, notes: advance.notes || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({
                ...prev,
                workerAdvances: [...prev.workerAdvances, { id: data.id, workerId: data.worker_id, date: data.date, amount: Number(data.amount), notes: data.notes }]
            }));
            toast('Advance recorded!', 'success');
        } catch (error: any) { toast('Failed to record advance', 'error'); }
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

    // ==================== SALARY DETAILS ====================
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
            }
            totalProductionSalary += amount;
            return { date: run.date, batchId: run.id.toString().slice(0, 8), bricksProduced: run.bricksProduced, ratePerUnit: worker.pieceRate || 0, unitType: 'Brick', amount };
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
                date: sale.date, saleRef: sale.billNo, workType: sale.labourType as LabourType,
                bricksInSale: sale.bricksSold, ratePerBrick: sale.pieceRate, amount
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

    // ==================== SALARY RECORD METHODS ====================
    const addSalaryRecord = useCallback(async (record: Omit<SalaryRecord, 'id' | 'workers'>) => {
        try {
            const { data, error } = await db().from('salary_records').insert({
                worker_id: record.worker_id, date: record.date,
                gross_salary: record.gross_salary, salary: record.salary, advance_deducted: record.advance_deducted || 0,
            }).select().single();
            if (error) throw error;
            setState(prev => ({
                ...prev,
                salaryRecords: [...prev.salaryRecords, { id: data.id, worker_id: data.worker_id, date: data.date, gross_salary: Number(data.gross_salary), salary: Number(data.salary), advance_deducted: Number(data.advance_deducted || 0) }]
            }));
            toast('Payout recorded!', 'success');
        } catch (error: any) { toast('Failed to record payout', 'error'); }
    }, []);

    const getSalaryRecordsByDate = useCallback(async (date: string): Promise<SalaryRecord[]> => {
        return state.salaryRecords.filter(sr => sr.date === date);
    }, [state.salaryRecords]);

    const updateSalaryRecordLocal = useCallback(async (id: string, updates: Partial<SalaryRecord>) => {
        try {
            const dbUpdates: any = {};
            if (updates.gross_salary !== undefined) dbUpdates.gross_salary = updates.gross_salary;
            if (updates.salary !== undefined) dbUpdates.salary = updates.salary;
            if (updates.advance_deducted !== undefined) dbUpdates.advance_deducted = updates.advance_deducted;
            if (updates.date !== undefined) dbUpdates.date = updates.date;
            if (Object.keys(dbUpdates).length > 0) {
                const { error } = await db().from('salary_records').update(dbUpdates).eq('id', id);
                if (error) throw error;
            }
            setState(prev => ({ ...prev, salaryRecords: prev.salaryRecords.map(sr => sr.id === id ? { ...sr, ...updates } : sr) }));
        } catch (error: any) { toast('Failed to update salary record', 'error'); }
    }, []);

    const deleteSalaryRecordLocal = useCallback(async (id: string) => {
        try {
            const { error } = await db().from('salary_records').delete().eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, salaryRecords: prev.salaryRecords.filter(sr => sr.id !== id) }));
            return true;
        } catch (error: any) { toast('Failed to delete salary record', 'error'); return false; }
    }, []);

    // ==================== ATTENDANCE METHODS ====================
    const upsertAttendanceRecord = useCallback(async (r: Partial<AttendanceRecord> & { date: string; workerId: string; source: AttendanceSource; }) => {
        try {
            setState(prev => {
                const existing = prev.attendanceRecords.find(ar => ar.date === r.date && ar.workerId === r.workerId);
                if (existing) {
                    // Update in DB
                    db().from('attendance_records').update({
                        status: r.status || existing.status, ot_hours: r.otHours ?? existing.otHours ?? 0,
                        notes: r.notes ?? existing.notes, source: r.source, source_ref_id: r.sourceRefId || existing.sourceRefId || null,
                    }).eq('id', existing.id).then(({ error }) => { if (error) console.error('[upsertAttendance update]', error); });
                    return { ...prev, attendanceRecords: prev.attendanceRecords.map(ar => ar.id === existing.id ? { ...existing, ...r, id: existing.id } : ar) };
                } else {
                    const tempId = crypto.randomUUID();
                    const newRec = { id: tempId, ...r, status: r.status || 'Present' } as AttendanceRecord;
                    // Insert in DB
                    db().from('attendance_records').insert({
                        worker_id: r.workerId, date: r.date, status: r.status || 'Present',
                        source: r.source, source_ref_id: r.sourceRefId || null, notes: r.notes || null, ot_hours: r.otHours || 0,
                    }).select().single().then(({ data, error }) => {
                        if (error) { console.error('[upsertAttendance insert]', error); return; }
                        // Update with real DB ID
                        setState(p => ({ ...p, attendanceRecords: p.attendanceRecords.map(ar => ar.id === tempId ? { ...ar, id: data.id } : ar) }));
                    });
                    return { ...prev, attendanceRecords: [...prev.attendanceRecords, newRec] };
                }
            });
        } catch (error: any) { toast(error?.message || 'Failed to update attendance', 'error'); }
    }, []);

    const deleteAttendanceRecords = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('attendance_records').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, attendanceRecords: prev.attendanceRecords.filter(ar => !ids.includes(ar.id)) }));
        } catch (error: any) { toast('Failed to delete attendance records', 'error'); }
    }, []);

    // ==================== PURCHASE METHODS ====================
    const addPurchase = useCallback(async (p: Omit<Purchase, 'id' | 'payments' | 'paymentStatus'>) => {
        try {
            const matId = materialNameToId.current[p.material] || null;
            const { data, error } = await db().from('purchases').insert({
                date: p.date, material_id: matId, quantity: p.quantity, amount: p.amount, vendor_id: p.vendorId || null,
            }).select().single();
            if (error) throw error;
            const newPurchase: Purchase = { id: data.id, date: data.date, material: p.material, quantity: Number(data.quantity), amount: Number(data.amount), vendorId: data.vendor_id || undefined, paymentStatus: 'Unpaid', payments: [] };
            setState(prev => ({ ...prev, purchases: [...prev.purchases, newPurchase] }));
            toast('Purchase added successfully!', 'success');
            return true;
        } catch (error: any) { toast(error?.message || 'Failed to add purchase', 'error'); return false; }
    }, []);

    const updatePurchase = useCallback(async (p: Purchase) => {
        try {
            const matId = materialNameToId.current[p.material] || null;
            const { error } = await db().from('purchases').update({
                date: p.date, material_id: matId, quantity: p.quantity, amount: p.amount, vendor_id: p.vendorId || null,
            }).eq('id', p.id);
            if (error) throw error;
            setState(prev => ({ ...prev, purchases: prev.purchases.map(pur => pur.id === p.id ? p : pur) }));
            return true;
        } catch (error: any) { toast(error?.message || 'Failed to update purchase', 'error'); return false; }
    }, []);

    const deletePurchases = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('purchases').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, purchases: prev.purchases.filter(p => !ids.includes(p.id)) }));
        } catch (error: any) { toast('Failed to delete purchases', 'error'); }
    }, []);

    // ==================== PRODUCTION METHODS ====================
    const addProductionRun = useCallback(async (run: Omit<ProductionRun, 'id' | 'materialConsumption' | 'totalMaterialCost'>, materialLedgers: MaterialLedgers) => {
        try {
            let totalMaterialCost = 0;
            state.materials.forEach(mat => {
                totalMaterialCost += (run.recipeUsed[mat] || 0) * run.bricksProduced * (materialLedgers[mat]?.avgCost || 0);
            });
            const { data, error } = await db().from('production_runs').insert({
                date: run.date, bricks_produced: run.bricksProduced, total_material_cost: totalMaterialCost,
                assigned_workers: run.assignedWorkers || [],
            }).select().single();
            if (error) throw error;

            const newRun: ProductionRun = { id: data.id, date: data.date, bricksProduced: data.bricks_produced, totalMaterialCost: Number(data.total_material_cost), assignedWorkers: data.assigned_workers || [], recipeUsed: run.recipeUsed, materialConsumption: {} };

            // Create attendance records for assigned workers
            const attInserts: any[] = [];
            if (run.assignedWorkers && run.assignedWorkers.length > 0) {
                run.assignedWorkers.forEach(aw => {
                    attInserts.push({ worker_id: aw.worker_id, date: run.date, status: 'Present', ot_hours: 0, notes: '', source: 'Production', source_ref_id: data.id });
                });
            }

            let newAttRecords: AttendanceRecord[] = [];
            if (attInserts.length > 0) {
                const { data: attData, error: attErr } = await db().from('attendance_records').insert(attInserts).select();
                if (!attErr && attData) {
                    newAttRecords = attData.map((ar: any) => ({ id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status, otHours: Number(ar.ot_hours || 0), notes: ar.notes, source: ar.source, sourceRefId: ar.source_ref_id }));
                }
            }

            setState(prev => ({ ...prev, productionRuns: [...prev.productionRuns, newRun], attendanceRecords: [...prev.attendanceRecords, ...newAttRecords] }));
        } catch (error: any) { toast('Failed to add production run', 'error'); }
    }, [state.materials]);

    const updateProductionRun = useCallback(async (run: Pick<ProductionRun, 'id' | 'date' | 'bricksProduced' | 'recipeUsed'>, materialLedgers: MaterialLedgers, assignedWorkers?: AssignedWorker[]) => {
        try {
            let totalMaterialCost = 0;
            state.materials.forEach(mat => {
                totalMaterialCost += (run.recipeUsed[mat] || 0) * run.bricksProduced * (materialLedgers[mat]?.avgCost || 0);
            });
            const { error } = await db().from('production_runs').update({
                date: run.date, bricks_produced: run.bricksProduced, total_material_cost: totalMaterialCost,
                assigned_workers: assignedWorkers || [],
            }).eq('id', run.id);
            if (error) throw error;

            // Update attendance records
            if (assignedWorkers && assignedWorkers.length > 0) {
                await db().from('attendance_records').delete().eq('source_ref_id', run.id);
                const attInserts = assignedWorkers.map(aw => ({ worker_id: aw.worker_id, date: run.date, status: 'Present', ot_hours: 0, notes: '', source: 'Production', source_ref_id: run.id }));
                const { data: attData } = await db().from('attendance_records').insert(attInserts).select();
                const newAtts: AttendanceRecord[] = (attData || []).map((ar: any) => ({ id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status, otHours: 0, notes: '', source: ar.source as AttendanceSource, sourceRefId: ar.source_ref_id }));
                setState(prev => ({
                    ...prev,
                    productionRuns: prev.productionRuns.map(pr => pr.id === run.id ? { ...pr, date: run.date, bricksProduced: run.bricksProduced, recipeUsed: run.recipeUsed, totalMaterialCost, assignedWorkers: assignedWorkers || pr.assignedWorkers } : pr),
                    attendanceRecords: [...prev.attendanceRecords.filter(ar => ar.sourceRefId !== run.id), ...newAtts]
                }));
            } else {
                setState(prev => ({
                    ...prev,
                    productionRuns: prev.productionRuns.map(pr => pr.id === run.id ? { ...pr, date: run.date, bricksProduced: run.bricksProduced, recipeUsed: run.recipeUsed, totalMaterialCost } : pr)
                }));
            }
        } catch (error: any) { toast('Failed to update production run', 'error'); }
    }, [state.materials]);

    const deleteProductionRuns = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('production_runs').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, productionRuns: prev.productionRuns.filter(pr => !ids.includes(pr.id)) }));
        } catch (error: any) { toast('Failed to delete production runs', 'error'); }
    }, []);

    // ==================== SALE METHODS ====================
    const addSale = useCallback(async (s: Omit<Sale, 'id' | 'paymentStatus' | 'payments' | 'cogs'> & { labourType?: LabourType; pieceRate?: number; assignedWorkers?: AssignedWorker[]; vehicleId?: string; driverId?: string; previousBalance?: number; }) => {
        try {
            const { data, error } = await db().from('sales').insert({
                date: s.date, bill_no: s.billNo, particulars: s.particulars,
                bricks_sold: s.bricksSold || null, price_per_brick: s.pricePerBrick || null, amount: s.amount,
                labour_type: s.labourType || 'Nil', piece_rate: s.pieceRate || 0,
                assigned_workers: s.assignedWorkers || [], invoice: s.invoice || null,
                vehicle_id: s.vehicleId || null, driver_id: s.driverId || null, previous_balance: s.previousBalance || 0,
            }).select().single();
            if (error) throw error;

            const newSale: Sale = {
                id: data.id, date: data.date, billNo: data.bill_no, particulars: data.particulars,
                bricksSold: data.bricks_sold, pricePerBrick: data.price_per_brick != null ? Number(data.price_per_brick) : undefined,
                amount: Number(data.amount), previousBalance: Number(data.previous_balance || 0),
                labourType: data.labour_type || 'Nil', pieceRate: Number(data.piece_rate || 0),
                assignedWorkers: data.assigned_workers || [], invoice: data.invoice,
                vehicleId: data.vehicle_id || undefined, driverId: data.driver_id || undefined,
                paymentStatus: 'Unpaid', payments: [],
            };

            // Create attendance records
            const attInserts: any[] = [];
            if (s.assignedWorkers && s.assignedWorkers.length > 0) {
                s.assignedWorkers.forEach(aw => { attInserts.push({ worker_id: aw.worker_id, date: s.date, status: 'Present', ot_hours: 0, notes: '', source: 'Sales', source_ref_id: data.id }); });
            }
            if (s.driverId) { attInserts.push({ worker_id: s.driverId, date: s.date, status: 'Present', ot_hours: 0, notes: '', source: 'Sales', source_ref_id: data.id }); }

            let newAttRecords: AttendanceRecord[] = [];
            if (attInserts.length > 0) {
                const { data: attData } = await db().from('attendance_records').insert(attInserts).select();
                if (attData) { newAttRecords = attData.map((ar: any) => ({ id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status, otHours: 0, notes: '', source: ar.source as AttendanceSource, sourceRefId: ar.source_ref_id })); }
            }

            setState(prev => ({ ...prev, sales: [...prev.sales, newSale], attendanceRecords: [...prev.attendanceRecords, ...newAttRecords] }));
            toast('Sale added successfully!', 'success');
        } catch (error: any) { toast('Failed to add sale', 'error'); }
    }, []);

    const updateSale = useCallback(async (s: Sale) => {
        try {
            const { error } = await db().from('sales').update({
                date: s.date, bill_no: s.billNo, particulars: s.particulars,
                bricks_sold: s.bricksSold || null, price_per_brick: s.pricePerBrick || null, amount: s.amount,
                labour_type: s.labourType || 'Nil', piece_rate: s.pieceRate || 0,
                assigned_workers: s.assignedWorkers || [], invoice: s.invoice || null,
                vehicle_id: s.vehicleId || null, driver_id: s.driverId || null, previous_balance: s.previousBalance || 0,
            }).eq('id', s.id);
            if (error) throw error;

            // Update attendance records
            await db().from('attendance_records').delete().eq('source_ref_id', s.id);
            const attInserts: any[] = [];
            if (s.assignedWorkers && s.assignedWorkers.length > 0) {
                s.assignedWorkers.forEach(aw => { attInserts.push({ worker_id: aw.worker_id, date: s.date, status: 'Present', ot_hours: 0, notes: '', source: 'Sales', source_ref_id: s.id }); });
            }
            if (s.driverId) { attInserts.push({ worker_id: s.driverId, date: s.date, status: 'Present', ot_hours: 0, notes: '', source: 'Sales', source_ref_id: s.id }); }

            let newAttRecords: AttendanceRecord[] = [];
            if (attInserts.length > 0) {
                const { data: attData } = await db().from('attendance_records').insert(attInserts).select();
                if (attData) { newAttRecords = attData.map((ar: any) => ({ id: ar.id, workerId: ar.worker_id, date: ar.date, status: ar.status, otHours: 0, notes: '', source: ar.source as AttendanceSource, sourceRefId: ar.source_ref_id })); }
            }

            setState(prev => ({
                ...prev,
                sales: prev.sales.map(sale => sale.id === s.id ? s : sale),
                attendanceRecords: [...prev.attendanceRecords.filter(ar => ar.sourceRefId !== s.id), ...newAttRecords]
            }));
        } catch (error: any) { toast('Failed to update sale', 'error'); }
    }, []);

    const deleteSales = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('sales').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, sales: prev.sales.filter(s => !ids.includes(s.id)) }));
        } catch (error: any) { toast('Failed to delete sales', 'error'); }
    }, []);

    // ==================== EXPENSE METHODS ====================
    const addExpense = useCallback(async (e: Omit<Expense, 'id'>) => {
        try {
            const { data, error } = await db().from('expenses').insert({
                date: e.date, title: e.title, category: e.category, amount: e.amount,
                notes: e.notes || null, damaged_bricks: e.damagedBricks || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, expenses: [...prev.expenses, { id: data.id, date: data.date, title: data.title, category: data.category, amount: Number(data.amount), notes: data.notes, damagedBricks: data.damaged_bricks }] }));
        } catch (error: any) { toast('Failed to add expense', 'error'); }
    }, []);

    const updateExpense = useCallback(async (e: Expense) => {
        try {
            const { error } = await db().from('expenses').update({
                date: e.date, title: e.title, category: e.category, amount: e.amount,
                notes: e.notes || null, damaged_bricks: e.damagedBricks || null,
            }).eq('id', e.id);
            if (error) throw error;
            setState(prev => ({ ...prev, expenses: prev.expenses.map(exp => exp.id === e.id ? e : exp) }));
        } catch (error: any) { toast('Failed to update expense', 'error'); }
    }, []);

    const deleteExpenses = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('expenses').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, expenses: prev.expenses.filter(e => !ids.includes(e.id)) }));
        } catch (error: any) { toast('Failed to delete expenses', 'error'); }
    }, []);

    // ==================== VENDOR STUBS (managed globally) ====================
    const addVendor = useCallback(async (_v: Omit<Vendor, 'id'>) => { toast('⚠️ Vendors are managed globally in General (All) tab', 'info'); }, []);
    const updateVendor = useCallback(async (_v: Vendor) => { toast('⚠️ Vendors are managed globally in General (All) tab', 'info'); }, []);
    const deleteVendors = useCallback(async (_ids: string[]) => { toast('⚠️ Vendors are managed globally in General (All) tab', 'info'); }, []);

    // ==================== PAYMENT METHODS ====================
    const addPaymentToPurchase = useCallback(async (pId: string, pay: Omit<PurchasePayment, 'id' | 'purchaseId'>) => {
        try {
            const { data, error } = await db().from('purchase_payments').insert({
                purchase_id: pId, date: pay.date, amount: pay.amount, mode: pay.mode, notes: pay.notes || null,
            }).select().single();
            if (error) throw error;
            const newPayment: PurchasePayment = { id: data.id, purchaseId: pId, date: data.date, amount: Number(data.amount), mode: data.mode, notes: data.notes };
            setState(prev => ({
                ...prev,
                purchases: prev.purchases.map(p => {
                    if (p.id === pId) {
                        const payments = [...(p.payments || []), newPayment];
                        const totalPaid = payments.reduce((sum, pm) => sum + pm.amount, 0);
                        let status: PaymentStatus = 'Unpaid';
                        if (totalPaid >= p.amount - 0.01) status = 'Paid';
                        else if (totalPaid > 0) status = 'Partially Paid';
                        return { ...p, payments, paymentStatus: status };
                    }
                    return p;
                })
            }));
            return true;
        } catch (error: any) { toast('Failed to add payment', 'error'); return false; }
    }, []);

    const deletePaymentFromPurchase = useCallback(async (pId: string, id: string) => {
        try {
            const { error } = await db().from('purchase_payments').delete().eq('id', id);
            if (error) throw error;
            setState(prev => ({
                ...prev,
                purchases: prev.purchases.map(p => {
                    if (p.id === pId) {
                        const payments = (p.payments || []).filter(pm => pm.id !== id);
                        const totalPaid = payments.reduce((sum, pm) => sum + pm.amount, 0);
                        let status: PaymentStatus = 'Unpaid';
                        if (totalPaid >= p.amount - 0.01) status = 'Paid';
                        else if (totalPaid > 0) status = 'Partially Paid';
                        return { ...p, payments, paymentStatus: status };
                    }
                    return p;
                })
            }));
            return true;
        } catch (error: any) { toast('Failed to delete payment', 'error'); return false; }
    }, []);

    const addPaymentToSale = useCallback(async (sId: string, pay: Omit<Payment, 'id'>) => {
        try {
            const { data, error } = await db().from('sale_payments').insert({
                sale_id: sId, date: pay.date, amount: pay.amount, mode: pay.mode, notes: pay.notes || null,
            }).select().single();
            if (error) throw error;
            const newPayment: Payment = { id: data.id, date: data.date, amount: Number(data.amount), mode: data.mode, notes: data.notes };
            setState(prev => ({
                ...prev,
                sales: prev.sales.map(s => {
                    if (s.id === sId) {
                        const payments = [...(s.payments || []), newPayment];
                        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
                        let status: PaymentStatus = 'Unpaid';
                        if (totalPaid >= s.amount - 0.01) status = 'Paid';
                        else if (totalPaid > 0) status = 'Partially Paid';
                        return { ...s, payments, paymentStatus: status };
                    }
                    return s;
                })
            }));
        } catch (error: any) { toast('Failed to add payment', 'error'); }
    }, []);

    const deletePaymentFromSale = useCallback(async (sId: string, id: string) => {
        try {
            const { error } = await db().from('sale_payments').delete().eq('id', id);
            if (error) throw error;
            setState(prev => ({
                ...prev,
                sales: prev.sales.map(s => {
                    if (s.id === sId) {
                        const payments = (s.payments || []).filter(p => p.id !== id);
                        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
                        let status: PaymentStatus = 'Unpaid';
                        if (totalPaid >= s.amount - 0.01) status = 'Paid';
                        else if (totalPaid > 0) status = 'Partially Paid';
                        return { ...s, payments, paymentStatus: status };
                    }
                    return s;
                })
            }));
        } catch (error: any) { toast('Failed to delete payment', 'error'); }
    }, []);

    // ==================== VEHICLE METHODS ====================
    const addVehicle = useCallback(async (v: Omit<Vehicle, 'id'>) => {
        try {
            const { data, error } = await db().from('vehicles').insert({
                vehicle_number: v.vehicleNumber, vehicle_type: v.vehicleType || null, owner_name: v.ownerName || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, vehicles: [...prev.vehicles, { id: data.id, vehicleNumber: data.vehicle_number, vehicleType: data.vehicle_type, ownerName: data.owner_name }] }));
        } catch (error: any) { toast('Failed to add vehicle', 'error'); }
    }, []);

    const updateVehicle = useCallback(async (v: Vehicle) => {
        try {
            const { error } = await db().from('vehicles').update({
                vehicle_number: v.vehicleNumber, vehicle_type: v.vehicleType || null, owner_name: v.ownerName || null,
            }).eq('id', v.id);
            if (error) throw error;
            setState(prev => ({ ...prev, vehicles: prev.vehicles.map(vehicle => vehicle.id === v.id ? v : vehicle) }));
        } catch (error: any) { toast('Failed to update vehicle', 'error'); }
    }, []);

    const deleteVehicles = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('vehicles').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, vehicles: prev.vehicles.filter(v => !ids.includes(v.id)) }));
        } catch (error: any) { toast('Failed to delete vehicles', 'error'); }
    }, []);

    // ==================== VENDOR PAYMENT METHODS ====================
    const addVendorPayment = useCallback(async (p: Omit<VendorPayment, 'id'>) => {
        try {
            const { data, error } = await db().from('vendor_payments').insert({
                vendor_id: p.vendorId, date: p.date, amount: p.amount, mode: p.mode, notes: p.notes || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, vendorPayments: [...prev.vendorPayments, { id: data.id, vendorId: data.vendor_id, date: data.date, amount: Number(data.amount), mode: data.mode, notes: data.notes }] }));
        } catch (error: any) { toast('Failed to add vendor payment', 'error'); }
    }, []);

    const deleteVendorPayments = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('vendor_payments').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, vendorPayments: prev.vendorPayments.filter(vp => !ids.includes(vp.id)) }));
        } catch (error: any) { toast('Failed to delete vendor payments', 'error'); }
    }, []);

    // ==================== RECIPE & SETTINGS METHODS ====================
    const updateRecipe = useCallback(async (material: Material, value: number) => {
        try {
            const matId = materialNameToId.current[material];
            if (matId && activeRecipeId.current) {
                await db().from('recipe_ingredients').upsert({ recipe_id: activeRecipeId.current, material_id: matId, quantity: value }, { onConflict: 'recipe_id,material_id' as any });
            }
            setState(prev => ({ ...prev, recipe: { ...prev.recipe, [material]: value } }));
        } catch (error: any) { toast('Failed to update recipe', 'error'); }
    }, []);

    const updateOpeningStock = useCallback(async (material: Material, quantity: number, price: number) => {
        try {
            const matId = materialNameToId.current[material];
            if (matId) {
                await db().from('opening_stock').upsert({ material_id: matId, quantity, price }, { onConflict: 'material_id' });
            }
            setState(prev => ({ ...prev, openingStock: { ...prev.openingStock, [material]: { quantity, price } } }));
        } catch (error: any) { toast('Failed to update opening stock', 'error'); }
    }, []);

    const updateOpeningBrickStock = useCallback(async (q: number, v: number) => {
        try {
            await db().from('settings').upsert({ id: 1, opening_brick_stock: q, opening_brick_value: v }, { onConflict: 'id' });
            setState(prev => ({ ...prev, settings: { ...prev.settings, openingBrickStock: q, openingBrickValue: v } }));
        } catch (error: any) { toast('Failed to update opening brick stock', 'error'); }
    }, []);

    const updateCompanyProfile = useCallback(async (p: Partial<CompanyProfile>) => {
        try {
            const merged = { ...state.settings.companyProfile, ...p };
            await db().from('settings').upsert({ id: 1, company_profile: merged }, { onConflict: 'id' });
            setState(prev => ({ ...prev, settings: { ...prev.settings, companyProfile: merged } }));
            return true;
        } catch (error: any) { toast('Failed to update company profile', 'error'); return false; }
    }, [state.settings.companyProfile]);

    // ==================== INVOICE METHODS ====================
    const saveInvoice = useCallback(async (inv: InvoiceDetails, sId: string) => {
        try {
            const { data, error } = await db().from('invoices').insert({
                sale_id: sId, bill_no: inv.billNo, invoice_date: inv.invoiceDate,
                invoice_data: inv, totals: { taxable: inv.taxableValue, tax: inv.totalTax, grandTotal: inv.invoiceTotal },
            }).select().single();
            if (error) throw error;
            // Update sale with invoice data
            await db().from('sales').update({ invoice: inv }).eq('id', sId);
            setState(prev => ({ ...prev, sales: prev.sales.map(s => s.id === sId ? { ...s, invoice: inv } : s) }));
            return data.id;
        } catch (error: any) { toast('Failed to save invoice', 'error'); return null; }
    }, []);

    const getInvoicesForSale = useCallback(async (saleId: string): Promise<InvoiceDetails[]> => {
        try {
            const { data, error } = await db().from('invoices').select('invoice_data').eq('sale_id', saleId);
            if (error) throw error;
            return (data || []).map((row: any) => row.invoice_data);
        } catch { return []; }
    }, []);

    // ==================== MATERIAL MANAGEMENT ====================
    const addMaterial = useCallback(async (material: string) => {
        try {
            const { data, error } = await db().from('materials').insert({ name: material }).select().single();
            if (error) throw error;
            materialNameToId.current[material] = data.id;
            materialIdToName.current[data.id] = material;
            setState(prev => ({
                ...prev,
                materials: [...prev.materials, material],
                recipe: { ...prev.recipe, [material]: 0 },
                openingStock: { ...prev.openingStock, [material]: { quantity: 0, price: 0 } },
            }));
            toast('Material added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add material', 'error'); }
    }, []);

    const updateMaterial = useCallback(async (oldMaterial: string, newMaterial: string) => {
        try {
            const matId = materialNameToId.current[oldMaterial];
            if (!matId) throw new Error('Material not found');
            const { error } = await db().from('materials').update({ name: newMaterial }).eq('id', matId);
            if (error) throw error;
            materialNameToId.current[newMaterial] = matId;
            delete materialNameToId.current[oldMaterial];
            materialIdToName.current[matId] = newMaterial;
            setState(prev => {
                const materials = prev.materials.map(m => m === oldMaterial ? newMaterial : m);
                const recipe = { ...prev.recipe }; recipe[newMaterial] = recipe[oldMaterial] || 0; delete recipe[oldMaterial];
                const openingStock = { ...prev.openingStock }; openingStock[newMaterial] = openingStock[oldMaterial] || { quantity: 0, price: 0 }; delete openingStock[oldMaterial];
                return { ...prev, materials, recipe, openingStock };
            });
            toast('Material updated!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update material', 'error'); }
    }, []);

    const deleteMaterial = useCallback(async (material: string) => {
        try {
            const matId = materialNameToId.current[material];
            if (!matId) throw new Error('Material not found');
            const { error } = await db().from('materials').delete().eq('id', matId);
            if (error) throw error;
            delete materialNameToId.current[material];
            delete materialIdToName.current[matId];
            setState(prev => {
                const materials = prev.materials.filter(m => m !== material);
                const recipe = { ...prev.recipe }; delete recipe[material];
                const openingStock = { ...prev.openingStock }; delete openingStock[material];
                return { ...prev, materials, recipe, openingStock };
            });
            toast('Material deleted!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to delete material', 'error'); }
    }, []);

    // ==================== EXPENSE CATEGORY MANAGEMENT ====================
    const addCustomExpenseCategory = useCallback((category: string) => {
        setState(prev => ({ ...prev, customExpenseCategories: [...prev.customExpenseCategories, category] }));
    }, []);
    const updateCustomExpenseCategory = useCallback((oldCat: string, newCat: string) => {
        setState(prev => ({ ...prev, customExpenseCategories: prev.customExpenseCategories.map(c => c === oldCat ? newCat : c) }));
    }, []);
    const deleteExpenseCategory = useCallback((category: string) => {
        setState(prev => ({ ...prev, deletedDefaultCategories: [...prev.deletedDefaultCategories, category], customExpenseCategories: prev.customExpenseCategories.filter(c => c !== category) }));
    }, []);

    // ==================== BULK IMPORT STUBS ====================
    const addMultipleSales = useCallback((sales: any[]) => {
        // TODO: Implement bulk import via Supabase
        return { imported: 0, skipped: 0 };
    }, []);
    const addMultiplePurchases = useCallback((purchases: any[]) => ({ imported: 0, skipped: 0 }), []);
    const addMultipleProductionRuns = useCallback((runs: any[]) => ({ imported: 0, skipped: 0 }), []);
    const addMultipleExpenses = useCallback((expenses: any[]) => ({ imported: 0, skipped: 0 }), []);
    const addMultipleVendors = useCallback((vendors: any[]) => ({ imported: 0, skipped: 0 }), []);

    // ==================== RETURN ====================
    return {
        state, setState, updateRecipe, updateOpeningStock, updateOpeningBrickStock, updateCompanyProfile,
        addPurchase, updatePurchase, deletePurchases, addProductionRun, updateProductionRun, deleteProductionRuns,
        addSale, updateSale, deleteSales, addMultipleSales,
        addExpense, updateExpense, deleteExpenses, addVendor, updateVendor, deleteVendors,
        addWorkerGroup, updateWorkerGroup, assignWorkersToGroup, deleteWorkerGroups, addWorker, updateWorker, deleteWorkers,
        addWorkerAdvance, getWorkerAdvances, getWorkerAdvanceBalance, getWorkerSalaryDetails,
        upsertAttendanceRecord, deleteAttendanceRecords, addVendorPayment, deleteVendorPayments,
        addPaymentToPurchase, deletePaymentFromPurchase, addPaymentToSale, deletePaymentFromSale,
        markSaleAsPaid: async () => {}, markSaleAsUnpaid: async () => {}, addSalaryRecord, getSalaryRecordsByDate, getSalaryRecordsForWorker,
        updateSalaryRecordLocal, deleteSalaryRecordLocal, clearData: () => {}, loadSeedData: () => {},
        addVehicle, updateVehicle, deleteVehicles,
        addCustomExpenseCategory, updateCustomExpenseCategory, deleteExpenseCategory,
        addMaterial, updateMaterial, deleteMaterial,
        addMultiplePurchases, addMultipleProductionRuns,
        addMultipleExpenses, addMultipleVendors,
        importUnifiedStockRegister: async () => ({ sales: 0, production: 0, openingUpdated: false }),
        saveInvoice, getInvoicesForSale, logInvoiceAction: () => {},
        undoStack: [], undoLastAction: () => {}, canUndo: false, redoStack: [], redoLastAction: () => {}, canRedo: false
    };
};
