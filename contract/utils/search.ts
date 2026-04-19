
import { GovSiteState, SearchResultGroup, SearchableItem } from '../types';
import { formatCurrency, formatDate } from './formatters';

// Helper for fuzzy search
const matches = (text: string | undefined | null, query: string) => {
    if (!text) return false;
    return text.toLowerCase().includes(query.toLowerCase());
};

export const performSearch = (query: string, state: GovSiteState): SearchResultGroup[] => {
    if (!query || query.trim().length === 0) return [];
    const q = query.trim();

    const results: SearchableItem[] = [];

    // Maps for ID lookup
    const vendorMap = new Map(state.vendors.map(v => [v.id, v.vendor_name]));
    const materialMap = new Map(state.material_master.map(m => [m.id, m.name]));
    const plantMap = new Map(state.plant.map(p => [p.id, p.name]));
    const supervisorMap = new Map(state.supervisors.map(s => [s.id, s.name]));
    const projectMap = new Map(state.projects.map(p => [p.id, p.name]));
    const vehicleMap = new Map(state.vehicle_master.map(v => [v.id, v.name]));

    // 1. Projects
    state.projects.forEach(p => {
        if (matches(p.name, q) || matches(p.contract_number, q) || matches(p.location, q) || matches(p.department, q) || matches(p.notes, q) || matches(String(p.contract_estimate), q)) {
            results.push({
                id: p.id,
                type: 'Project',
                title: p.name,
                description: `${p.contract_number} • ${p.location}`,
                page: 'Projects',
                projectId: p.id,
                projectTab: 'Overview',
                original: p
            });
        }
    });

    // 2. Ledger Expenses
    state.ledger_expenses.forEach(e => {
        if (matches(e.title, q) || matches(e.category, q)) {
            const ledger = state.ledgers.find(l => l.id === e.ledger_id);
            const projectName = ledger ? projectMap.get(ledger.project_id) || 'Unknown Project' : 'Unknown Project';
            const supervisorName = ledger ? supervisorMap.get(ledger.supervisor_id || '') : '';
            
            results.push({
                id: e.id,
                type: 'Ledger',
                title: e.title,
                description: `${formatCurrency(e.amount)} • ${projectName} ${supervisorName ? `• ${supervisorName}` : ''}`,
                date: e.date,
                page: 'Projects',
                projectId: ledger?.project_id,
                projectTab: 'Ledger',
                original: e
            });
        }
    });

    // 3. Material Purchases
    state.material_purchases.forEach(p => {
        const materialName = materialMap.get(p.material_id) || 'Unknown Material';
        const vendorName = vendorMap.get(p.supplier_id) || 'Unknown Vendor';
        
        if (matches(materialName, q) || matches(vendorName, q) || matches(p.notes, q)) {
            const projectName = projectMap.get(p.project_id) || 'Unknown Project';
            results.push({
                id: p.id,
                type: 'Material',
                title: `${materialName} from ${vendorName}`,
                description: `${p.quantity} ${p.unit} • ${projectName}`,
                date: p.date,
                page: 'Projects',
                projectId: p.project_id,
                projectTab: 'Materials',
                original: p
            });
        }
    });

    // 4. Plant
    state.plant.forEach(p => {
        if (matches(p.name, q) || matches(p.code, q) || matches(p.type, q)) {
             results.push({
                id: p.id,
                type: 'Plant',
                title: `${p.name} (${p.code})`,
                description: `${p.type} • ${formatCurrency(p.cost_per_hour)}/hr`,
                page: 'Projects',
                original: p
            });
        }
    });
    
    // Plant Logs
    state.plant_logs.forEach(l => {
        const plant = state.plant.find(p => p.id === l.plant_id);
        const plantName = plant ? plant.name : 'Unknown';
        if (matches(plantName, q) || matches(l.notes, q)) {
            const projectName = projectMap.get(l.project_id) || 'Unknown Project';
            results.push({
                id: l.id,
                type: 'Plant',
                title: `${plantName} Log`,
                description: `${l.total_hours} hrs • ${projectName}`,
                date: l.date,
                page: 'Projects',
                projectId: l.project_id,
                projectTab: 'Plant / Equipment',
                original: l
            });
        }
    });
    
    // Plant Expenses
    state.plant_expenses.forEach(pe => {
        if (matches(pe.particulars, q) || matches(pe.details, q)) {
            const projectName = projectMap.get(pe.project_id) || 'Unknown Project';
            results.push({
                id: pe.id,
                type: 'Expense',
                title: pe.particulars,
                description: `Plant Exp • ${formatCurrency(pe.amount)} • ${projectName}`,
                date: pe.date,
                page: 'Projects',
                projectId: pe.project_id,
                projectTab: 'Plant Expense',
                original: pe
            });
        }
    });

    // 5. Vehicles
    state.vehicle_master.forEach(v => {
        if (matches(v.name, q) || matches(v.reg_number, q)) {
            results.push({
                id: v.id,
                type: 'Vehicle',
                title: `${v.name} (${v.reg_number})`,
                description: `${v.owner_type}`,
                page: 'Projects',
                original: v
            });
        }
    });
    
    state.vehicle_logs.forEach(l => {
         if (matches(l.vehicle_name, q) || matches(l.notes, q)) {
            const projectName = projectMap.get(l.project_id) || 'Unknown Project';
            results.push({
                id: l.id,
                type: 'Vehicle',
                title: `${l.vehicle_name} Log`,
                description: `${l.total_hours || 0} hrs • ${projectName}`,
                date: l.date,
                page: 'Projects',
                projectId: l.project_id,
                projectTab: 'Vehicles',
                original: l
            });
        }
    });

    // 6. Other Expenses
    state.other_expenses.forEach(e => {
        if (matches(e.particulars, q) || matches(e.notes, q)) {
            const projectName = projectMap.get(e.project_id) || 'Unknown Project';
            results.push({
                id: e.id,
                type: 'Expense',
                title: e.particulars,
                description: `${formatCurrency(e.amount)} • ${projectName}`,
                date: e.date,
                page: 'Projects',
                projectId: e.project_id,
                projectTab: 'Other Expenses',
                original: e
            });
        }
    });

    // 7. Commissions
    state.commissions.forEach(c => {
        if (matches(c.person_name, q) || matches(c.description, q) || matches(c.role, q)) {
            const projectName = projectMap.get(c.project_id) || 'Unknown Project';
            results.push({
                id: c.id,
                type: 'Commission',
                title: `${c.person_name} (${c.role})`,
                description: `${formatCurrency(c.amount)} • ${projectName}`,
                date: c.date,
                page: 'Projects',
                projectId: c.project_id,
                projectTab: 'Commission',
                original: c
            });
        }
    });

    // 8. Bills
    state.bills.forEach(b => {
        if (matches(b.bill_number, q) || matches(b.work_description, q) || matches(b.remarks, q)) {
            const projectName = projectMap.get(b.project_id) || 'Unknown Project';
            results.push({
                id: b.id,
                type: 'Bill',
                title: `Bill #${b.bill_number}`,
                description: `${formatCurrency(b.net_payable_amount)} • ${b.payment_status} • ${projectName}`,
                date: b.bill_date,
                page: 'Projects',
                projectId: b.project_id,
                projectTab: 'Bills',
                original: b
            });
        }
    });

    // 9. Vendors
    state.vendors.forEach(v => {
        if (matches(v.vendor_name, q) || matches(v.contact_person, q) || matches(v.phone_number, q) || matches(v.email, q) || matches(v.service_type, q)) {
            results.push({
                id: v.id,
                type: 'Vendor',
                title: v.vendor_name,
                description: `${v.service_type || 'Vendor'} • ${v.phone_number || v.email || 'No contact'}`,
                page: 'Vendors',
                original: v
            });
        }
    });

    // 10. Supervisors
    state.supervisors.forEach(s => {
        if (matches(s.name, q) || matches(s.phone, q) || matches(s.email, q) || matches(s.notes, q)) {
            results.push({
                id: s.id,
                type: 'Supervisor',
                title: s.name,
                description: `${s.phone || 'No phone'} • ${s.email || ''}`,
                page: 'Supervisors',
                original: s
            });
        }
    });
    
    // Grouping results by Type
    const grouped = results.reduce((acc, item) => {
        const category = item.type;
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(item);
        return acc;
    }, {} as Record<string, SearchableItem[]>);
    
    const priority = ['Project', 'Bill', 'Ledger', 'Expense', 'Material', 'Vehicle', 'Plant', 'Commission', 'Vendor', 'Supervisor'];

    return Object.entries(grouped)
        .sort(([catA], [catB]) => {
            const idxA = priority.indexOf(catA);
            const idxB = priority.indexOf(catB);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return catA.localeCompare(catB);
        })
        .map(([category, items]) => ({
            category: category === 'Project' ? 'Projects' : category + 's',
            items: items.slice(0, 5),
        }));
};
