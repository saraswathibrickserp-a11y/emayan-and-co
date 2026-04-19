import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from '../../utils/toast';
import {
    GovSiteState, Project, Supervisor, Vendor, Ledger, LedgerExpense,
    MaterialPurchase, Plant, PlantLog, PlantExpense, VehicleMaster, VehicleLog,
    OtherExpense, Bill, Commission, Attachment, Person, LedgerStatus,
    GovAppStateHook, MaterialMaster, BillStatus
} from '../types';
import { INITIAL_LEDGER_EXPENSE_CATEGORIES, INITIAL_OTHER_EXPENSE_CATEGORIES } from '../constants';
import { db } from '../../utils/supabaseHelpers';

const initialEmptyState: GovSiteState = {
    projects: [], supervisors: [], vendors: [], ledgers: [], ledger_expenses: [],
    material_master: [], material_purchases: [], plant: [], plant_logs: [],
    plant_expenses: [], vehicle_master: [], vehicle_logs: [], other_expenses: [],
    bills: [], commissions: [], attachments: [], people: [], inventory_movements: [],
    audit_log: [], undo_redo_log: [],
    ledger_expense_categories: INITIAL_LEDGER_EXPENSE_CATEGORIES,
    other_expense_categories: INITIAL_OTHER_EXPENSE_CATEGORIES,
};

export const useGovAppState = (): GovAppStateHook => {
    const [state, setState] = useState<GovSiteState>(initialEmptyState);
    const stateRef = useRef(state);
    useEffect(() => { stateRef.current = state; }, [state]);

    // ==================== LOAD FROM SUPABASE ====================
    useEffect(() => { loadFromSupabase(); }, []);

    async function loadFromSupabase() {
        try {
            const s = db();
            const [
                projectsRes, supervisorsRes, vendorsRes, ledgersRes, ledgerExpRes,
                matMasterRes, matPurchRes, plantRes, plantLogsRes, plantExpRes,
                vehMasterRes, vehLogsRes, otherExpRes, billsRes, billPayRes,
                commissionsRes, attachmentsRes, peopleRes, invMovRes,
                projVendorsRes, projSupsRes, appSettingsRes,
            ] = await Promise.all([
                s.from('projects').select('*').order('created_at', { ascending: false }),
                s.from('supervisors').select('*').order('name'),
                s.from('vendors').select('*').order('vendor_name'),
                s.from('ledgers').select('*').order('date', { ascending: false }),
                s.from('ledger_expenses').select('*'),
                s.from('material_master').select('*').order('name'),
                s.from('material_purchases').select('*').order('date', { ascending: false }),
                s.from('plant').select('*'),
                s.from('plant_logs').select('*').order('date', { ascending: false }),
                s.from('plant_expenses').select('*').order('date', { ascending: false }),
                s.from('vehicle_master').select('*'),
                s.from('vehicle_logs').select('*').order('date', { ascending: false }),
                s.from('other_expenses').select('*').order('date', { ascending: false }),
                s.from('bills').select('*').order('bill_date', { ascending: false }),
                s.from('bill_payments').select('*'),
                s.from('commissions').select('*').order('date', { ascending: false }),
                s.from('attachments').select('*'),
                s.from('people').select('*'),
                s.from('inventory_movements').select('*').order('date', { ascending: false }),
                s.from('project_vendors').select('*'),
                s.from('project_supervisors').select('*'),
                s.from('app_settings').select('*'),
            ]);

            const projVendorMap: Record<string, string[]> = {};
            (projVendorsRes.data || []).forEach((pv: any) => { if (!projVendorMap[pv.project_id]) projVendorMap[pv.project_id] = []; projVendorMap[pv.project_id].push(pv.vendor_id); });
            const projSupMap: Record<string, string[]> = {};
            (projSupsRes.data || []).forEach((ps: any) => { if (!projSupMap[ps.project_id]) projSupMap[ps.project_id] = []; projSupMap[ps.project_id].push(ps.supervisor_id); });

            const billPayMap: Record<string, any[]> = {};
            (billPayRes.data || []).forEach((bp: any) => { if (!billPayMap[bp.bill_id]) billPayMap[bp.bill_id] = []; billPayMap[bp.bill_id].push({ id: bp.id, date: bp.date, amount: Number(bp.amount), notes: bp.notes }); });

            const billAttMap: Record<string, string[]> = {};
            (attachmentsRes.data || []).forEach((a: any) => { if (a.owner_type === 'Bill') { if (!billAttMap[a.owner_id]) billAttMap[a.owner_id] = []; billAttMap[a.owner_id].push(a.id); } });

            const projects: Project[] = (projectsRes.data || []).map((p: any) => ({
                ...p, contract_estimate: Number(p.contract_estimate || 0), total_length_km: p.total_length_km ? Number(p.total_length_km) : undefined,
                vendor_ids: projVendorMap[p.id] || [], supervisor_ids: projSupMap[p.id] || [],
            }));
            const supervisors: Supervisor[] = supervisorsRes.data || [];
            const vendors: Vendor[] = (vendorsRes.data || []).map((v: any) => ({
                id: v.id, vendor_name: v.vendor_name, contact_person: v.contact_person, phone_number: v.phone_number,
                email: v.email, address: v.address, service_type: v.service_type, gst_number: v.gst_number,
                pan_number: v.pan_number, notes: v.notes, created_at: v.created_at, updated_at: v.updated_at,
            }));
            const ledgers: Ledger[] = (ledgersRes.data || []).map((l: any) => ({
                ...l, opening_balance: Number(l.opening_balance || 0), credit: Number(l.credit || 0),
                total_credit: Number(l.opening_balance || 0) + Number(l.credit || 0),
                expenses_total: Number(l.expenses_total || 0), cost: Number(l.cost || 0), closing_balance: Number(l.closing_balance || 0),
            }));
            const ledger_expenses: LedgerExpense[] = (ledgerExpRes.data || []).map((e: any) => ({ ...e, amount: Number(e.amount || 0) }));
            const material_master: MaterialMaster[] = (matMasterRes.data || []).map((m: any) => ({ ...m, default_price: Number(m.default_price || 0), reorder_threshold: Number(m.reorder_threshold || 0) }));
            const material_purchases: MaterialPurchase[] = (matPurchRes.data || []).map((p: any) => {
                const q = Number(p.quantity || 0), ppu = Number(p.price_per_unit || 0), vr = Number(p.vehicle_rent || 0), oc = Number(p.other_charges || 0);
                return { ...p, quantity: q, price_per_unit: ppu, total_price: q * ppu, vehicle_rent: vr, other_charges: oc, total_expenses: q * ppu + vr + oc };
            });
            const plant: Plant[] = (plantRes.data || []).map((p: any) => ({ ...p, cost_per_hour: Number(p.cost_per_hour || 0), maintenance_interval_hours: Number(p.maintenance_interval_hours || 0), last_maintenance_hours: Number(p.last_maintenance_hours || 0) }));
            const plant_logs: PlantLog[] = (plantLogsRes.data || []).map((l: any) => ({ ...l, start_reading: Number(l.start_reading || 0), end_reading: Number(l.end_reading || 0), total_hours: Number(l.total_hours || 0), cost_per_hour: Number(l.cost_per_hour || 0), total_cost: Number(l.total_cost || 0) }));
            const plant_expenses: PlantExpense[] = (plantExpRes.data || []).map((e: any) => ({ ...e, amount: Number(e.amount || 0) }));
            const vehicle_master: VehicleMaster[] = (vehMasterRes.data || []).map((v: any) => ({ ...v, default_cost_per_hour: Number(v.default_cost_per_hour || 0) }));
            const vehicle_logs: VehicleLog[] = (vehLogsRes.data || []).map((l: any) => ({ ...l, start_reading: Number(l.start_reading || 0), end_reading: Number(l.end_reading || 0), total_hours: Number(l.total_hours || 0), cost_per_hour: Number(l.cost_per_hour || 0), total_cost: Number(l.total_cost || 0), advance_paid: Number(l.advance_paid || 0) }));
            const other_expenses: OtherExpense[] = (otherExpRes.data || []).map((e: any) => ({ ...e, amount: Number(e.amount || 0) }));
            const bills: Bill[] = (billsRes.data || []).map((b: any) => ({ ...b, bill_amount: Number(b.bill_amount || 0), net_payable_amount: Number(b.net_payable_amount || 0), deductions: b.deductions || [], payments: billPayMap[b.id] || [], attachment_ids: billAttMap[b.id] || [] }));
            const commissions: Commission[] = (commissionsRes.data || []).map((c: any) => ({ ...c, amount: Number(c.amount || 0) }));
            const attachments: Attachment[] = (attachmentsRes.data || []).map((a: any) => ({ ...a, file_content: a.file_path || '', metadata: a.metadata || {} }));
            const people: Person[] = peopleRes.data || [];
            const inventory_movements = (invMovRes.data || []).map((im: any) => ({ ...im, qty_in: Number(im.qty_in || 0), qty_out: Number(im.qty_out || 0), reference: im.reference_id || '' }));

            let ledger_expense_categories = INITIAL_LEDGER_EXPENSE_CATEGORIES;
            let other_expense_categories = INITIAL_OTHER_EXPENSE_CATEGORIES;
            if (appSettingsRes.data) {
                const lecSetting = appSettingsRes.data.find((s: any) => s.key === 'ledger_expense_categories');
                const oecSetting = appSettingsRes.data.find((s: any) => s.key === 'other_expense_categories');
                if (lecSetting?.value) ledger_expense_categories = lecSetting.value;
                if (oecSetting?.value) other_expense_categories = oecSetting.value;
            }

            setState({
                projects, supervisors, vendors, ledgers, ledger_expenses,
                material_master, material_purchases, plant, plant_logs, plant_expenses,
                vehicle_master, vehicle_logs, other_expenses, bills, commissions,
                attachments, people, inventory_movements,
                audit_log: [], undo_redo_log: [],
                ledger_expense_categories, other_expense_categories,
            });
        } catch (error: any) {
            console.error('[useGovAppState] Failed to load from Supabase:', error);
            toast('Failed to load Contract data from database', 'error');
        }
    }

    // ==================== PROJECT METHODS ====================
    // Interface: addProject(p: Omit<Project, 'id'|'created_at'|'updated_at'|'vendor_ids'|'supervisor_ids'>)
    const addProject = useCallback(async (project: any) => {
        try {
            const { vendor_ids, supervisor_ids, id, created_at, updated_at, ...rest } = project;
            const { data, error } = await db().from('projects').insert({
                name: rest.name, contract_number: rest.contract_number || null, department: rest.department || null,
                location: rest.location, start_date: rest.start_date || null, end_date: rest.end_date || null,
                status: rest.status || 'Draft', contract_estimate: rest.contract_estimate || 0,
                total_length_km: rest.total_length_km || null, notes: rest.notes || null,
            }).select().single();
            if (error) throw error;
            const newProject: Project = { ...data, contract_estimate: Number(data.contract_estimate || 0), total_length_km: data.total_length_km ? Number(data.total_length_km) : undefined, vendor_ids: [], supervisor_ids: [] };
            setState(prev => ({ ...prev, projects: [...prev.projects, newProject] }));
            toast('Project added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add project', 'error'); }
    }, []);

    // Interface: updateProject(p: Project) — callers pass full merged Project
    const updateProject = useCallback(async (project: Project) => {
        try {
            const { id, vendor_ids, supervisor_ids, created_at, ...rest } = project as any;
            const { error } = await db().from('projects').update({ ...rest, updated_at: new Date().toISOString() }).eq('id', id);
            if (error) throw error;
            if (vendor_ids !== undefined) {
                await db().from('project_vendors').delete().eq('project_id', id);
                if (vendor_ids.length) await db().from('project_vendors').insert(vendor_ids.map((vid: string) => ({ project_id: id, vendor_id: vid })));
            }
            if (supervisor_ids !== undefined) {
                await db().from('project_supervisors').delete().eq('project_id', id);
                if (supervisor_ids.length) await db().from('project_supervisors').insert(supervisor_ids.map((sid: string) => ({ project_id: id, supervisor_id: sid })));
            }
            setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === id ? { ...p, ...project, updated_at: new Date().toISOString() } : p) }));
            toast('Project updated!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update project', 'error'); }
    }, []);

    // Interface: deleteProjects(ids: string[])
    const deleteProjects = useCallback(async (ids: string[]) => {
        try {
            for (const id of ids) {
                await db().from('project_vendors').delete().eq('project_id', id);
                await db().from('project_supervisors').delete().eq('project_id', id);
            }
            const { error } = await db().from('projects').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, projects: prev.projects.filter(p => !ids.includes(p.id)) }));
            toast('Project(s) deleted!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to delete project(s)', 'error'); }
    }, []);

    // ==================== SUPERVISOR METHODS ====================
    const addSupervisor = useCallback(async (supervisor: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = supervisor;
            const { data, error } = await db().from('supervisors').insert({ name: rest.name, phone: rest.phone || null, email: rest.email || null, notes: rest.notes || null }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, supervisors: [...prev.supervisors, data] }));
            toast('Supervisor added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add supervisor', 'error'); }
    }, []);

    // Interface: updateSupervisor(s: Supervisor) — callers pass full object
    const updateSupervisor = useCallback(async (supervisor: Supervisor) => {
        try {
            const { id, created_at, ...rest } = supervisor as any;
            const { error } = await db().from('supervisors').update({ ...rest, updated_at: new Date().toISOString() }).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, supervisors: prev.supervisors.map(s => s.id === id ? { ...s, ...supervisor, updated_at: new Date().toISOString() } : s) }));
            toast('Supervisor updated!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update supervisor', 'error'); }
    }, []);

    // Interface: deleteSupervisors(ids: string[])
    const deleteSupervisors = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('supervisors').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, supervisors: prev.supervisors.filter(s => !ids.includes(s.id)) }));
            toast('Supervisor(s) deleted!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to delete supervisor(s)', 'error'); }
    }, []);

    const linkSupervisorsToProject = useCallback(async (projectId: string, supervisorIds: string[]) => {
        try {
            await db().from('project_supervisors').delete().eq('project_id', projectId);
            if (supervisorIds.length) await db().from('project_supervisors').insert(supervisorIds.map(sid => ({ project_id: projectId, supervisor_id: sid })));
            setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === projectId ? { ...p, supervisor_ids: supervisorIds } : p) }));
            toast('Supervisors linked!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to link supervisors', 'error'); }
    }, []);

    const unlinkSupervisorFromProject = useCallback(async (projectId: string, supervisorId: string) => {
        try {
            await db().from('project_supervisors').delete().eq('project_id', projectId).eq('supervisor_id', supervisorId);
            setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === projectId ? { ...p, supervisor_ids: p.supervisor_ids.filter(sid => sid !== supervisorId) } : p) }));
            toast('Supervisor unlinked!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to unlink supervisor', 'error'); }
    }, []);

    // ==================== VENDOR METHODS ====================
    const addVendor = useCallback(async (vendor: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = vendor;
            const { data, error } = await db().from('vendors').insert({
                vendor_name: rest.vendor_name, contact_person: rest.contact_person || null,
                phone_number: rest.phone_number || null, email: rest.email || null,
                address: rest.address || null, service_type: rest.service_type || null,
                gst_number: rest.gst_number || null, pan_number: rest.pan_number || null, notes: rest.notes || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, vendors: [...prev.vendors, data] }));
            toast('Vendor added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add vendor', 'error'); }
    }, []);

    // Interface: updateVendor(v: Vendor) — callers pass full object
    const updateVendor = useCallback(async (vendor: Vendor) => {
        try {
            const { id, created_at, ...rest } = vendor as any;
            const { error } = await db().from('vendors').update({ ...rest, updated_at: new Date().toISOString() }).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, vendors: prev.vendors.map(v => v.id === id ? { ...v, ...vendor } : v) }));
            toast('Vendor updated!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update vendor', 'error'); }
    }, []);

    // Interface: deleteVendors(ids: string[])
    const deleteVendors = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('vendors').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, vendors: prev.vendors.filter(v => !ids.includes(v.id)) }));
            toast('Vendor(s) deleted!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to delete vendor(s)', 'error'); }
    }, []);

    const addMultipleVendors = useCallback((vendorsArr: any[]) => {
        let imported = 0, skipped = 0;
        vendorsArr.forEach(v => { addVendor(v); imported++; });
        return { imported, skipped };
    }, [addVendor]);

    const linkVendorsToProject = useCallback(async (projectId: string, vendorIds: string[]) => {
        try {
            await db().from('project_vendors').delete().eq('project_id', projectId);
            if (vendorIds.length) await db().from('project_vendors').insert(vendorIds.map(vid => ({ project_id: projectId, vendor_id: vid })));
            setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === projectId ? { ...p, vendor_ids: vendorIds } : p) }));
            toast('Vendors linked!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to link vendors', 'error'); }
    }, []);

    const unlinkVendorFromProject = useCallback(async (projectId: string, vendorId: string) => {
        try {
            await db().from('project_vendors').delete().eq('project_id', projectId).eq('vendor_id', vendorId);
            setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === projectId ? { ...p, vendor_ids: p.vendor_ids.filter(vid => vid !== vendorId) } : p) }));
            toast('Vendor unlinked!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to unlink vendor', 'error'); }
    }, []);

    const addVendorAndLinkToProject = useCallback(async (vendorData: any, projectId: string) => {
        try {
            const { data, error } = await db().from('vendors').insert({
                vendor_name: vendorData.vendor_name, contact_person: vendorData.contact_person || null,
                phone_number: vendorData.phone_number || null, email: vendorData.email || null,
                address: vendorData.address || null, service_type: vendorData.service_type || null,
                gst_number: vendorData.gst_number || null, pan_number: vendorData.pan_number || null, notes: vendorData.notes || null,
            }).select().single();
            if (error) throw error;
            await db().from('project_vendors').insert({ project_id: projectId, vendor_id: data.id });
            setState(prev => ({
                ...prev,
                vendors: [...prev.vendors, data],
                projects: prev.projects.map(p => p.id === projectId ? { ...p, vendor_ids: [...p.vendor_ids, data.id] } : p),
            }));
            toast('Vendor added and linked!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add vendor', 'error'); }
    }, []);

    // ==================== LEDGER METHODS ====================
    // Interface: addLedger(ledgerData: any, expenses: any[])
    const addLedger = useCallback(async (ledgerData: any, expenses: any[] = []) => {
        try {
            const { total_credit, id, created_at, updated_at, ...rest } = ledgerData;
            const { data, error } = await db().from('ledgers').insert({
                project_id: rest.project_id, supervisor_id: rest.supervisor_id || null, date: rest.date,
                opening_balance: rest.opening_balance || 0, credit: rest.credit || 0,
                expenses_total: rest.expenses_total || 0, cost: rest.cost || 0,
                closing_balance: rest.closing_balance || 0, status: rest.status || 'Draft',
                notes: rest.notes || null, created_by: rest.created_by || null,
            }).select().single();
            if (error) throw error;
            const newLedger: Ledger = { ...data, opening_balance: Number(data.opening_balance), credit: Number(data.credit), total_credit: Number(data.opening_balance) + Number(data.credit), expenses_total: Number(data.expenses_total), cost: Number(data.cost), closing_balance: Number(data.closing_balance) };
            let newExpenses: LedgerExpense[] = [];
            if (expenses.length) {
                const { data: expData } = await db().from('ledger_expenses').insert(expenses.map((e: any) => ({ ledger_id: data.id, category: e.category, title: e.title, amount: e.amount, date: e.date }))).select();
                newExpenses = (expData || []).map((e: any) => ({ ...e, amount: Number(e.amount) }));
            }
            setState(prev => ({ ...prev, ledgers: [...prev.ledgers, newLedger], ledger_expenses: [...prev.ledger_expenses, ...newExpenses] }));
            toast('Ledger added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add ledger', 'error'); }
    }, []);

    // Interface: updateLedger(ledgerData: Ledger, expenses: any[])
    // Callers pass (fullLedger, expenses[])
    const updateLedger = useCallback(async (ledgerData: any, expenses: any[] = []) => {
        try {
            const id = ledgerData.id;
            const { total_credit, created_at, ...rest } = ledgerData;
            const dbU = { ...rest }; delete dbU.id;
            dbU.updated_at = new Date().toISOString();
            const { error } = await db().from('ledgers').update(dbU).eq('id', id);
            if (error) throw error;
            // Replace expenses
            await db().from('ledger_expenses').delete().eq('ledger_id', id);
            let newExpenses: LedgerExpense[] = [];
            if (expenses.length) {
                const { data: expData } = await db().from('ledger_expenses').insert(expenses.map((e: any) => ({ ledger_id: id, category: e.category, title: e.title, amount: e.amount, date: e.date }))).select();
                newExpenses = (expData || []).map((e: any) => ({ ...e, amount: Number(e.amount) }));
            }
            setState(prev => ({
                ...prev,
                ledgers: prev.ledgers.map(l => {
                    if (l.id !== id) return l;
                    const updated = { ...l, ...ledgerData };
                    updated.total_credit = Number(updated.opening_balance) + Number(updated.credit);
                    return updated;
                }),
                ledger_expenses: [...prev.ledger_expenses.filter(e => e.ledger_id !== id), ...newExpenses],
            }));
            toast('Ledger updated!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to update ledger', 'error'); }
    }, []);

    // Interface: upsertLedger(ledgerData: Partial<Ledger> & { project_id, date }, expenses: any[])
    const upsertLedger = useCallback(async (ledgerData: any, expenses: any[] = []) => {
        try {
            const existing = stateRef.current.ledgers.find(l => l.id === ledgerData.id);
            if (existing) {
                await updateLedger({ ...existing, ...ledgerData }, expenses);
            } else {
                await addLedger(ledgerData, expenses);
            }
        } catch (error: any) { toast(error?.message || 'Failed to upsert ledger', 'error'); }
    }, [addLedger, updateLedger]);

    // Interface: deleteLedgers(ids: string[])
    const deleteLedgers = useCallback(async (ids: string[]) => {
        try {
            for (const id of ids) await db().from('ledger_expenses').delete().eq('ledger_id', id);
            const { error } = await db().from('ledgers').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, ledgers: prev.ledgers.filter(l => !ids.includes(l.id)), ledger_expenses: prev.ledger_expenses.filter(e => !ids.includes(e.ledger_id)) }));
            toast('Ledger(s) deleted!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to delete ledger(s)', 'error'); }
    }, []);

    const addLedgerExpense = useCallback(async (expense: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = expense;
            const { data, error } = await db().from('ledger_expenses').insert({ ledger_id: rest.ledger_id, category: rest.category, title: rest.title, amount: rest.amount, date: rest.date }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, ledger_expenses: [...prev.ledger_expenses, { ...data, amount: Number(data.amount) }] }));
        } catch (error: any) { toast(error?.message || 'Failed to add expense', 'error'); }
    }, []);

    const updateLedgerExpense = useCallback(async (id: string, updates: Partial<LedgerExpense>) => {
        try {
            const dbU = { ...updates } as any; delete dbU.id; delete dbU.created_at;
            dbU.updated_at = new Date().toISOString();
            const { error } = await db().from('ledger_expenses').update(dbU).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, ledger_expenses: prev.ledger_expenses.map(e => e.id === id ? { ...e, ...updates } : e) }));
        } catch (error: any) { toast(error?.message || 'Failed to update expense', 'error'); }
    }, []);

    const deleteLedgerExpense = useCallback(async (id: string) => {
        try {
            const { error } = await db().from('ledger_expenses').delete().eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, ledger_expenses: prev.ledger_expenses.filter(e => e.id !== id) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete expense', 'error'); }
    }, []);

    // ==================== MATERIAL METHODS ====================
    const addMaterialMaster = useCallback(async (material: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = material;
            const { data, error } = await db().from('material_master').insert({ name: rest.name, default_unit: rest.default_unit, default_price: rest.default_price || 0, reorder_threshold: rest.reorder_threshold || 0 }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, material_master: [...prev.material_master, { ...data, default_price: Number(data.default_price), reorder_threshold: Number(data.reorder_threshold) }] }));
            toast('Material added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add material', 'error'); }
    }, []);

    const updateMaterialMaster = useCallback(async (material: any) => {
        try {
            const id = material.id;
            const { created_at, ...rest } = material; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('material_master').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, material_master: prev.material_master.map(m => m.id === id ? { ...m, ...material } : m) }));
        } catch (error: any) { toast(error?.message || 'Failed to update material', 'error'); }
    }, []);

    // Interface: deleteMaterialMasters(ids: string[])
    const deleteMaterialMasters = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('material_master').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, material_master: prev.material_master.filter(m => !ids.includes(m.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete material(s)', 'error'); }
    }, []);

    const addMaterialPurchase = useCallback(async (purchase: any) => {
        try {
            const { id, total_price, total_expenses, created_at, updated_at, ...rest } = purchase;
            const { data, error } = await db().from('material_purchases').insert({
                project_id: rest.project_id, date: rest.date, supplier_id: rest.supplier_id || null,
                material_id: rest.material_id || null, quantity: rest.quantity || 0,
                unit: rest.unit || null, price_per_unit: rest.price_per_unit || 0,
                vehicle_rent: rest.vehicle_rent || 0, other_charges: rest.other_charges || 0, notes: rest.notes || null,
            }).select().single();
            if (error) throw error;
            const q = Number(data.quantity || 0), ppu = Number(data.price_per_unit || 0), vr = Number(data.vehicle_rent || 0), oc = Number(data.other_charges || 0);
            setState(prev => ({ ...prev, material_purchases: [...prev.material_purchases, { ...data, quantity: q, price_per_unit: ppu, total_price: q * ppu, vehicle_rent: vr, other_charges: oc, total_expenses: q * ppu + vr + oc }] }));
            toast('Purchase added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add purchase', 'error'); }
    }, []);

    const updateMaterialPurchase = useCallback(async (purchase: any) => {
        try {
            const id = purchase.id;
            const { created_at, total_price, total_expenses, ...rest } = purchase; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('material_purchases').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, material_purchases: prev.material_purchases.map(p => {
                if (p.id !== id) return p;
                const u = { ...p, ...purchase };
                u.total_price = u.quantity * u.price_per_unit;
                u.total_expenses = u.total_price + u.vehicle_rent + u.other_charges;
                return u;
            }) }));
        } catch (error: any) { toast(error?.message || 'Failed to update purchase', 'error'); }
    }, []);

    // Interface: deleteMaterialPurchases(ids: string[])
    const deleteMaterialPurchases = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('material_purchases').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, material_purchases: prev.material_purchases.filter(p => !ids.includes(p.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete purchase(s)', 'error'); }
    }, []);

    // ==================== PLANT METHODS ====================
    const addPlant = useCallback(async (p: any) => {
        try {
            const { id, created_at, updated_at, assigned_project_id, ...rest } = p;
            const { data, error } = await db().from('plant').insert({
                name: rest.name, code: rest.code || null, type: rest.type || null,
                owner: rest.owner, vendor_id: rest.vendor_id || null,
                cost_per_hour: rest.cost_per_hour || 0, maintenance_interval_hours: rest.maintenance_interval_hours || 0,
                last_maintenance_hours: rest.last_maintenance_hours || 0,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, plant: [...prev.plant, { ...data, cost_per_hour: Number(data.cost_per_hour), maintenance_interval_hours: Number(data.maintenance_interval_hours), last_maintenance_hours: Number(data.last_maintenance_hours) }] }));
            toast('Plant added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add plant', 'error'); }
    }, []);

    const updatePlant = useCallback(async (p: any) => {
        try {
            const id = p.id;
            const { created_at, assigned_project_id, ...rest } = p; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('plant').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, plant: prev.plant.map(pl => pl.id === id ? { ...pl, ...p } : pl) }));
        } catch (error: any) { toast(error?.message || 'Failed to update plant', 'error'); }
    }, []);

    // Interface: deletePlant(ids: string[])
    const deletePlant = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('plant').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, plant: prev.plant.filter(p => !ids.includes(p.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete plant(s)', 'error'); }
    }, []);

    const addPlantLog = useCallback(async (log: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = log;
            const { data, error } = await db().from('plant_logs').insert({
                project_id: rest.project_id, plant_id: rest.plant_id, date: rest.date,
                start_reading: rest.start_reading, end_reading: rest.end_reading,
                total_hours: rest.total_hours, cost_per_hour: rest.cost_per_hour,
                total_cost: rest.total_cost, notes: rest.notes || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, plant_logs: [...prev.plant_logs, { ...data, start_reading: Number(data.start_reading), end_reading: Number(data.end_reading), total_hours: Number(data.total_hours), cost_per_hour: Number(data.cost_per_hour), total_cost: Number(data.total_cost) }] }));
        } catch (error: any) { toast(error?.message || 'Failed to add plant log', 'error'); }
    }, []);

    const updatePlantLog = useCallback(async (log: any) => {
        try {
            const id = log.id;
            const { created_at, ...rest } = log; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('plant_logs').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, plant_logs: prev.plant_logs.map(l => l.id === id ? { ...l, ...log } : l) }));
        } catch (error: any) { toast(error?.message || 'Failed to update plant log', 'error'); }
    }, []);

    // Interface: deletePlantLogs(ids: string[])
    const deletePlantLogs = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('plant_logs').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, plant_logs: prev.plant_logs.filter(l => !ids.includes(l.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete plant log(s)', 'error'); }
    }, []);

    // Interface: addPlantExpenses(expenses: any[]) — plural, array
    const addPlantExpenses = useCallback(async (expenses: any[]) => {
        try {
            const inserts = expenses.map(e => ({ project_id: e.project_id, date: e.date, particulars: e.particulars, amount: e.amount, details: e.details || null }));
            const { data, error } = await db().from('plant_expenses').insert(inserts).select();
            if (error) throw error;
            setState(prev => ({ ...prev, plant_expenses: [...prev.plant_expenses, ...(data || []).map((e: any) => ({ ...e, amount: Number(e.amount) }))] }));
        } catch (error: any) { toast(error?.message || 'Failed to add plant expense(s)', 'error'); }
    }, []);

    // Interface: deletePlantExpenses(ids: string[])
    const deletePlantExpenses = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('plant_expenses').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, plant_expenses: prev.plant_expenses.filter(e => !ids.includes(e.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete plant expense(s)', 'error'); }
    }, []);

    // Interface: updatePlantExpense(expense: PlantExpense)
    const updatePlantExpense = useCallback(async (expense: any) => {
        try {
            const id = expense.id;
            const { created_at, ...rest } = expense; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('plant_expenses').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, plant_expenses: prev.plant_expenses.map(e => e.id === id ? { ...e, ...expense } : e) }));
        } catch (error: any) { toast(error?.message || 'Failed to update plant expense', 'error'); }
    }, []);

    // ==================== VEHICLE METHODS ====================
    const addVehicleMaster = useCallback(async (vehicle: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = vehicle;
            const { data, error } = await db().from('vehicle_master').insert({ name: rest.name, reg_number: rest.reg_number, owner_type: rest.owner_type, default_cost_per_hour: rest.default_cost_per_hour || 0 }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, vehicle_master: [...prev.vehicle_master, { ...data, default_cost_per_hour: Number(data.default_cost_per_hour) }] }));
            toast('Vehicle added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add vehicle', 'error'); }
    }, []);

    const updateVehicleMaster = useCallback(async (vehicle: any) => {
        try {
            const id = vehicle.id;
            const { created_at, ...rest } = vehicle; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('vehicle_master').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, vehicle_master: prev.vehicle_master.map(v => v.id === id ? { ...v, ...vehicle } : v) }));
        } catch (error: any) { toast(error?.message || 'Failed to update vehicle', 'error'); }
    }, []);

    // Interface: deleteVehicleMaster(ids: string[])
    const deleteVehicleMaster = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('vehicle_master').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, vehicle_master: prev.vehicle_master.filter(v => !ids.includes(v.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete vehicle(s)', 'error'); }
    }, []);

    // Interface: addVehicleLogs(logs: any[]) — plural, array
    const addVehicleLogs = useCallback(async (logs: any[]) => {
        try {
            const inserts = logs.map(log => ({
                project_id: log.project_id, vehicle_id: log.vehicle_id || null, vehicle_type: log.vehicle_type,
                vendor_id: log.vendor_id || null, vehicle_name: log.vehicle_name, date: log.date,
                start_reading: log.start_reading, end_reading: log.end_reading, total_hours: log.total_hours,
                cost_per_hour: log.cost_per_hour, total_cost: log.total_cost, advance_paid: log.advance_paid || 0, notes: log.notes || null,
            }));
            const { data, error } = await db().from('vehicle_logs').insert(inserts).select();
            if (error) throw error;
            setState(prev => ({ ...prev, vehicle_logs: [...prev.vehicle_logs, ...(data || []).map((l: any) => ({ ...l, start_reading: Number(l.start_reading), end_reading: Number(l.end_reading), total_hours: Number(l.total_hours), cost_per_hour: Number(l.cost_per_hour), total_cost: Number(l.total_cost), advance_paid: Number(l.advance_paid || 0) }))] }));
        } catch (error: any) { toast(error?.message || 'Failed to add vehicle log(s)', 'error'); }
    }, []);

    // Interface: deleteVehicleLogs(ids: string[])
    const deleteVehicleLogs = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('vehicle_logs').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, vehicle_logs: prev.vehicle_logs.filter(l => !ids.includes(l.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete vehicle log(s)', 'error'); }
    }, []);

    // Interface: updateVehicleLog(log: VehicleLog)
    const updateVehicleLog = useCallback(async (log: any) => {
        try {
            const id = log.id;
            const { created_at, ...rest } = log; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('vehicle_logs').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, vehicle_logs: prev.vehicle_logs.map(l => l.id === id ? { ...l, ...log } : l) }));
        } catch (error: any) { toast(error?.message || 'Failed to update vehicle log', 'error'); }
    }, []);

    // ==================== OTHER EXPENSE METHODS ====================
    const addOtherExpense = useCallback(async (expense: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = expense;
            const { data, error } = await db().from('other_expenses').insert({ project_id: rest.project_id, date: rest.date, particulars: rest.particulars, category: rest.category, amount: rest.amount, vendor_id: rest.vendor_id || null, notes: rest.notes || null }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, other_expenses: [...prev.other_expenses, { ...data, amount: Number(data.amount) }] }));
        } catch (error: any) { toast(error?.message || 'Failed to add expense', 'error'); }
    }, []);

    const updateOtherExpense = useCallback(async (expense: any) => {
        try {
            const id = expense.id;
            const { created_at, ...rest } = expense; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('other_expenses').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, other_expenses: prev.other_expenses.map(e => e.id === id ? { ...e, ...expense } : e) }));
        } catch (error: any) { toast(error?.message || 'Failed to update expense', 'error'); }
    }, []);

    // Interface: deleteOtherExpenses(ids: string[])
    const deleteOtherExpenses = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('other_expenses').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, other_expenses: prev.other_expenses.filter(e => !ids.includes(e.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete expense(s)', 'error'); }
    }, []);

    // Interface: addMultipleOtherExpenses(expenses: any[])
    const addMultipleOtherExpenses = useCallback(async (expenses: any[]) => {
        for (const e of expenses) await addOtherExpense(e);
    }, [addOtherExpense]);

    // ==================== BILL METHODS ====================
    // Interface: addBill(data: any, attachments: any[])
    const addBill = useCallback(async (bill: any, attachments: any[] = []) => {
        try {
            const { id, payments, attachment_ids, created_at, updated_at, ...rest } = bill;
            const { data, error } = await db().from('bills').insert({
                project_id: rest.project_id, bill_number: rest.bill_number, bill_type: rest.bill_type || null,
                bill_date: rest.bill_date, work_description: rest.work_description || null,
                bill_amount: rest.bill_amount || 0, deductions: rest.deductions || [],
                net_payable_amount: rest.net_payable_amount || 0,
                payment_status: rest.payment_status || 'Pending', remarks: rest.remarks || null,
            }).select().single();
            if (error) throw error;
            // Insert inline payments
            let billPayments: any[] = [];
            if (payments?.length) {
                const { data: payData } = await db().from('bill_payments').insert(payments.map((p: any) => ({ bill_id: data.id, date: p.date, amount: p.amount, notes: p.notes || null }))).select();
                billPayments = (payData || []).map((p: any) => ({ id: p.id, date: p.date, amount: Number(p.amount), notes: p.notes }));
            }
            // Insert attachments
            let newAttIds: string[] = [];
            if (attachments?.length) {
                const attInserts = attachments.map(a => ({ project_id: rest.project_id, owner_type: 'Bill', owner_id: data.id, file_path: a.file_content || null, file_type: a.file_type || null, document_name: a.document_name || null, category: a.category || null, notes: a.notes || null, metadata: a.metadata || null, uploaded_by: a.uploaded_by || null }));
                const { data: attData } = await db().from('attachments').insert(attInserts).select();
                if (attData) {
                    newAttIds = attData.map(a => a.id);
                    setState(prev => ({ ...prev, attachments: [...prev.attachments, ...attData.map((a: any) => ({ ...a, file_content: a.file_path || '', metadata: a.metadata || {} }))] }));
                }
            }
            setState(prev => ({ ...prev, bills: [...prev.bills, { ...data, bill_amount: Number(data.bill_amount), net_payable_amount: Number(data.net_payable_amount), deductions: data.deductions || [], payments: billPayments, attachment_ids: newAttIds }] }));
            toast('Bill added!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add bill', 'error'); }
    }, []);

    // Interface: updateBill(data: any, attachments: any[])
    // Callers pass (mergedBill, attachments[])
    const updateBill = useCallback(async (bill: any, attachments: any[] = []) => {
        try {
            const id = bill.id;
            const { payments, attachment_ids, created_at, ...rest } = bill; delete rest.id;
            rest.updated_at = new Date().toISOString();
            // Remove computed/embedded fields before DB update
            delete rest.payments; delete rest.attachment_ids;
            const { error } = await db().from('bills').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, bills: prev.bills.map(b => b.id === id ? { ...b, ...bill } : b) }));
        } catch (error: any) { toast(error?.message || 'Failed to update bill', 'error'); }
    }, []);

    // Interface: deleteBills(ids: string[])
    const deleteBills = useCallback(async (ids: string[]) => {
        try {
            for (const id of ids) await db().from('bill_payments').delete().eq('bill_id', id);
            const { error } = await db().from('bills').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, bills: prev.bills.filter(b => !ids.includes(b.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete bill(s)', 'error'); }
    }, []);

    // Interface: addPaymentToBill(billId: string, payment: any)
    const addPaymentToBill = useCallback(async (billId: string, payment: any) => {
        try {
            const { data, error } = await db().from('bill_payments').insert({ bill_id: billId, date: payment.date, amount: payment.amount, notes: payment.notes || null }).select().single();
            if (error) throw error;
            const newPayment = { id: data.id, date: data.date, amount: Number(data.amount), notes: data.notes };
            setState(prev => ({ ...prev, bills: prev.bills.map(b => {
                if (b.id !== billId) return b;
                const updatedPayments = [...(b.payments || []), newPayment];
                const totalPaid = updatedPayments.reduce((s, p) => s + p.amount, 0);
                let status = b.payment_status;
                if (totalPaid >= b.net_payable_amount) status = 'Paid' as BillStatus;
                else if (totalPaid > 0) status = 'Partially Paid' as BillStatus;
                // Update status in DB
                db().from('bills').update({ payment_status: status }).eq('id', billId);
                return { ...b, payments: updatedPayments, payment_status: status };
            }) }));
            toast('Payment recorded!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to add payment', 'error'); }
    }, []);

    // ==================== COMMISSION METHODS ====================
    const addCommission = useCallback(async (commission: any) => {
        try {
            const { id, created_at, updated_at, ...rest } = commission;
            const { data, error } = await db().from('commissions').insert({
                project_id: rest.project_id, date: rest.date, person_name: rest.person_name,
                role: rest.role || null, commission_type: rest.commission_type,
                description: rest.description || null, amount: rest.amount || 0,
                status: rest.status || 'Pending', paid_date: rest.paid_date || null, payment_mode: rest.payment_mode || null,
            }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, commissions: [...prev.commissions, { ...data, amount: Number(data.amount) }] }));
        } catch (error: any) { toast(error?.message || 'Failed to add commission', 'error'); }
    }, []);

    const updateCommission = useCallback(async (commission: any) => {
        try {
            const id = commission.id;
            const { created_at, ...rest } = commission; delete rest.id;
            rest.updated_at = new Date().toISOString();
            const { error } = await db().from('commissions').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, commissions: prev.commissions.map(c => c.id === id ? { ...c, ...commission } : c) }));
        } catch (error: any) { toast(error?.message || 'Failed to update commission', 'error'); }
    }, []);

    // Interface: deleteCommissions(ids: string[])
    const deleteCommissions = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('commissions').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, commissions: prev.commissions.filter(c => !ids.includes(c.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete commission(s)', 'error'); }
    }, []);

    // ==================== DOCUMENT / ATTACHMENT METHODS ====================
    // Interface: addDocuments(docs: any[]) — array of attachment objects
    const addDocuments = useCallback(async (docs: any[]) => {
        try {
            const inserts = docs.map(d => ({
                project_id: d.project_id, owner_type: d.owner_type, owner_id: d.owner_id,
                file_path: d.file_content || null, file_type: d.file_type || null,
                document_name: d.document_name || null, category: d.category || null,
                notes: d.notes || null, metadata: d.metadata || null, uploaded_by: d.uploaded_by || null,
            }));
            const { data, error } = await db().from('attachments').insert(inserts).select();
            if (error) throw error;
            setState(prev => ({ ...prev, attachments: [...prev.attachments, ...(data || []).map((a: any) => ({ ...a, file_content: a.file_path || '', metadata: a.metadata || {} }))] }));
            toast('Document(s) uploaded!', 'success');
        } catch (error: any) { toast(error?.message || 'Failed to upload document(s)', 'error'); }
    }, []);

    // Interface: updateDocument(doc: any)
    const updateDocument = useCallback(async (doc: any) => {
        try {
            const id = doc.id;
            const { file_content, ...rest } = doc; delete rest.id; delete rest.uploaded_at;
            if (file_content !== undefined) rest.file_path = file_content;
            const { error } = await db().from('attachments').update(rest).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, attachments: prev.attachments.map(a => a.id === id ? { ...a, ...doc } : a) }));
        } catch (error: any) { toast(error?.message || 'Failed to update document', 'error'); }
    }, []);

    // Interface: deleteDocument(id: string)
    const deleteDocument = useCallback(async (id: string) => {
        try {
            const { error } = await db().from('attachments').delete().eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, attachments: prev.attachments.filter(a => a.id !== id) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete document', 'error'); }
    }, []);

    // ==================== PERSON METHODS ====================
    const addPerson = useCallback(async (person: any) => {
        try {
            const { id, created_at, ...rest } = person;
            const { data, error } = await db().from('people').insert({ name: rest.name, role: rest.role || null }).select().single();
            if (error) throw error;
            setState(prev => ({ ...prev, people: [...prev.people, data] }));
        } catch (error: any) { toast(error?.message || 'Failed to add person', 'error'); }
    }, []);

    const updatePerson = useCallback(async (person: any) => {
        try {
            const id = person.id;
            const { error } = await db().from('people').update({ name: person.name, role: person.role }).eq('id', id);
            if (error) throw error;
            setState(prev => ({ ...prev, people: prev.people.map(p => p.id === id ? { ...p, ...person } : p) }));
        } catch (error: any) { toast(error?.message || 'Failed to update person', 'error'); }
    }, []);

    // Interface: deletePeople(ids: string[])
    const deletePeople = useCallback(async (ids: string[]) => {
        try {
            const { error } = await db().from('people').delete().in('id', ids);
            if (error) throw error;
            setState(prev => ({ ...prev, people: prev.people.filter(p => !ids.includes(p.id)) }));
        } catch (error: any) { toast(error?.message || 'Failed to delete person(s)', 'error'); }
    }, []);

    // ==================== CATEGORY METHODS ====================
    const addLedgerExpenseCategory = useCallback(async (category: string) => {
        setState(prev => {
            const updated = [...(prev.ledger_expense_categories || []), category];
            db().from('app_settings').upsert({ key: 'ledger_expense_categories', value: updated }, { onConflict: 'key' });
            return { ...prev, ledger_expense_categories: updated };
        });
    }, []);
    const updateLedgerExpenseCategory = useCallback(async (oldCat: string, newCat: string) => {
        setState(prev => {
            const updated = (prev.ledger_expense_categories || []).map(c => c === oldCat ? newCat : c);
            db().from('app_settings').upsert({ key: 'ledger_expense_categories', value: updated }, { onConflict: 'key' });
            return { ...prev, ledger_expense_categories: updated };
        });
    }, []);
    const deleteLedgerExpenseCategory = useCallback(async (category: string) => {
        setState(prev => {
            const updated = (prev.ledger_expense_categories || []).filter(c => c !== category);
            db().from('app_settings').upsert({ key: 'ledger_expense_categories', value: updated }, { onConflict: 'key' });
            return { ...prev, ledger_expense_categories: updated };
        });
    }, []);
    const addOtherExpenseCategory = useCallback(async (category: string) => {
        setState(prev => {
            const updated = [...(prev.other_expense_categories || []), category];
            db().from('app_settings').upsert({ key: 'other_expense_categories', value: updated }, { onConflict: 'key' });
            return { ...prev, other_expense_categories: updated };
        });
    }, []);
    const updateOtherExpenseCategory = useCallback(async (oldCat: string, newCat: string) => {
        setState(prev => {
            const updated = (prev.other_expense_categories || []).map(c => c === oldCat ? newCat : c);
            db().from('app_settings').upsert({ key: 'other_expense_categories', value: updated }, { onConflict: 'key' });
            return { ...prev, other_expense_categories: updated };
        });
    }, []);
    const deleteOtherExpenseCategory = useCallback(async (category: string) => {
        setState(prev => {
            const updated = (prev.other_expense_categories || []).filter(c => c !== category);
            db().from('app_settings').upsert({ key: 'other_expense_categories', value: updated }, { onConflict: 'key' });
            return { ...prev, other_expense_categories: updated };
        });
    }, []);

    // ==================== COMPUTED / UTILITY METHODS ====================
    // Interface: getProjectFinancialSummary(projectId: string) => any
    const getProjectFinancialSummary = useCallback((projectId: string) => {
        const s = stateRef.current;
        const project = s.projects.find(p => p.id === projectId);
        if (!project) return null;
        const projectLedgers = s.ledgers.filter(l => l.project_id === projectId);
        const totalCredit = projectLedgers.reduce((sum, l) => sum + (l.total_credit || 0), 0);
        const totalExpenses = projectLedgers.reduce((sum, l) => sum + (l.expenses_total || 0), 0);
        const projectMaterials = s.material_purchases.filter(p => p.project_id === projectId);
        const totalMaterialCost = projectMaterials.reduce((sum, p) => sum + (p.total_expenses || 0), 0);
        const projectPlantLogs = s.plant_logs.filter(l => l.project_id === projectId);
        const totalPlantCost = projectPlantLogs.reduce((sum, l) => sum + (l.total_cost || 0), 0);
        const projectPlantExpenses = s.plant_expenses.filter(e => e.project_id === projectId);
        const totalPlantExpenses = projectPlantExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
        const projectVehicleLogs = s.vehicle_logs.filter(l => l.project_id === projectId);
        const totalVehicleCost = projectVehicleLogs.reduce((sum, l) => sum + (l.total_cost || 0), 0);
        const projectOtherExpenses = s.other_expenses.filter(e => e.project_id === projectId);
        const totalOtherExpenses = projectOtherExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
        const projectCommissions = s.commissions.filter(c => c.project_id === projectId);
        const totalCommissions = projectCommissions.reduce((sum, c) => sum + (c.amount || 0), 0);
        const projectBills = s.bills.filter(b => b.project_id === projectId);
        const totalBilled = projectBills.reduce((sum, b) => sum + (b.bill_amount || 0), 0);
        const totalReceived = projectBills.reduce((sum, b) => sum + (b.payments || []).reduce((ps: number, p: any) => ps + (p.amount || 0), 0), 0);
        const allExpenses = totalExpenses + totalMaterialCost + totalPlantCost + totalPlantExpenses + totalVehicleCost + totalOtherExpenses + totalCommissions;
        const contract_estimate = project.contract_estimate || 0;
        const remainingBalance = contract_estimate - allExpenses;
        const expensePercentage = contract_estimate > 0 ? (allExpenses / contract_estimate) * 100 : 0;
        const expenseBreakdown: Record<string, number> = {
            'Site Ledger': totalExpenses, 'Materials': totalMaterialCost, 'Plant Logs': totalPlantCost,
            'Plant Expenses': totalPlantExpenses, 'Vehicles': totalVehicleCost, 'Other': totalOtherExpenses, 'Commissions': totalCommissions,
        };
        return {
            project, totalCredit, totalExpenses, totalMaterialCost, totalPlantCost, totalPlantExpenses,
            totalVehicleCost, totalOtherExpenses, totalCommissions, totalBilled, totalReceived, allExpenses,
            profit: totalBilled - allExpenses, balance: totalReceived - allExpenses,
            contract_estimate, remainingBalance, expensePercentage, expenseBreakdown,
        };
    }, []);

    // Interface: getPNLDataForProject(projectId: string, startDate: string, endDate: string) => any
    const getPNLDataForProject = useCallback((projectId: string, startDate: string, endDate: string) => {
        const s = stateRef.current;
        const inRange = (d: string) => d >= startDate && d <= endDate;

        const projectBills = s.bills.filter(b => b.project_id === projectId && inRange(b.bill_date));
        const totalIncome = projectBills.reduce((sum, b) => sum + (b.bill_amount || 0), 0);

        const ledgerExp = s.ledger_expenses.filter(e => {
            const ledger = s.ledgers.find(l => l.id === e.ledger_id);
            return ledger && ledger.project_id === projectId && inRange(e.date);
        }).reduce((sum, e) => sum + (e.amount || 0), 0);

        const matExp = s.material_purchases.filter(p => p.project_id === projectId && inRange(p.date)).reduce((sum, p) => sum + (p.total_expenses || 0), 0);
        const plantLogExp = s.plant_logs.filter(l => l.project_id === projectId && inRange(l.date)).reduce((sum, l) => sum + (l.total_cost || 0), 0);
        const plantExp = s.plant_expenses.filter(e => e.project_id === projectId && inRange(e.date)).reduce((sum, e) => sum + (e.amount || 0), 0);
        const vehExp = s.vehicle_logs.filter(l => l.project_id === projectId && inRange(l.date)).reduce((sum, l) => sum + (l.total_cost || 0), 0);
        const otherExp = s.other_expenses.filter(e => e.project_id === projectId && inRange(e.date)).reduce((sum, e) => sum + (e.amount || 0), 0);
        const commExp = s.commissions.filter(c => c.project_id === projectId && inRange(c.date)).reduce((sum, c) => sum + (c.amount || 0), 0);

        const totalExpenses = ledgerExp + matExp + plantLogExp + plantExp + vehExp + otherExp + commExp;
        const netResult = totalIncome - totalExpenses;

        return {
            totalIncome, totalExpenses, netResult,
            income: totalIncome, expenses: totalExpenses, profit: netResult,
            breakdown: { ledger: ledgerExp, material: matExp, plant: plantLogExp + plantExp, vehicle: vehExp, other: otherExp, commission: commExp },
            bills: projectBills,
        };
    }, []);

    // Interface: getLastClosingBalanceForSupervisor(supervisorId: string, beforeDate?: string)
    const getLastClosingBalanceForSupervisor = useCallback((supervisorId: string, beforeDate?: string) => {
        const s = stateRef.current;
        const supervisorLedgers = s.ledgers
            .filter(l => l.supervisor_id === supervisorId && (!beforeDate || l.date < beforeDate))
            .sort((a, b) => b.date.localeCompare(a.date));
        if (supervisorLedgers.length === 0) return null;
        const latest = supervisorLedgers[0];
        return { amount: latest.closing_balance, date: latest.date, project_id: latest.project_id };
    }, []);

    // Undo/Redo stubs
    const undoLastAction = useCallback(async () => { /* no-op */ }, []);
    const redoLastAction = useCallback(async () => { /* no-op */ }, []);

    // ==================== RETURN HOOK ====================
    return {
        state,
        addProject, updateProject, deleteProjects,
        addSupervisor, updateSupervisor, deleteSupervisors,
        linkSupervisorsToProject, unlinkSupervisorFromProject,
        addVendor, updateVendor, deleteVendors,
        addMultipleVendors, linkVendorsToProject, unlinkVendorFromProject, addVendorAndLinkToProject,
        addLedger, updateLedger, upsertLedger, deleteLedgers,
        addLedgerExpense, updateLedgerExpense, deleteLedgerExpense,
        addMaterialMaster, updateMaterialMaster, deleteMaterialMasters,
        addMaterialPurchase, updateMaterialPurchase, deleteMaterialPurchases,
        addPlant, updatePlant, deletePlant,
        addPlantLog, updatePlantLog, deletePlantLogs,
        addPlantExpenses, updatePlantExpense, deletePlantExpenses,
        addVehicleMaster, updateVehicleMaster, deleteVehicleMaster,
        addVehicleLogs, updateVehicleLog, deleteVehicleLogs,
        addOtherExpense, updateOtherExpense, deleteOtherExpenses, addMultipleOtherExpenses,
        addBill, updateBill, deleteBills, addPaymentToBill,
        addCommission, updateCommission, deleteCommissions,
        addDocuments, updateDocument, deleteDocument,
        addPerson, updatePerson, deletePeople,
        addLedgerExpenseCategory, updateLedgerExpenseCategory, deleteLedgerExpenseCategory,
        addOtherExpenseCategory, updateOtherExpenseCategory, deleteOtherExpenseCategory,
        getProjectFinancialSummary, getPNLDataForProject, getLastClosingBalanceForSupervisor,
        undoLastAction, redoLastAction,
        loadSeedData: () => {},
    } as any as GovAppStateHook;
};
