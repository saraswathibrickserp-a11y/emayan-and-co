
import { GovSiteState, ProjectStatus, EquipmentOwner, VehicleOwner, BillStatus, CommissionStatus, CommissionType, LedgerStatus, AttachmentOwner, InventoryReason, PaymentMode } from '../types';
import { INITIAL_LEDGER_EXPENSE_CATEGORIES, INITIAL_OTHER_EXPENSE_CATEGORIES } from '../constants';

const now = new Date().toISOString();

// Helper to generate past dates
const daysAgo = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0];
};

export const govSeedData: GovSiteState = {
    projects: [
        {
            id: 'proj_001',
            name: 'NH Road Construction – Phase 1',
            contract_number: 'NH-P1-001',
            department: 'National Highways Authority',
            location: 'Madurai Bypass Road',
            start_date: daysAgo(90),
            end_date: daysAgo(-180), // 6 months in future
            status: ProjectStatus.ACTIVE,
            contract_estimate: 25000000,
            total_length_km: 15.5,
            notes: 'Widening of existing 2-lane road to 4-lane including drainage works. Key priority project.',
            vendor_ids: ['ven_001', 'ven_002', 'ven_003', 'ven_004', 'ven_005'],
            supervisor_ids: ['sup_001', 'sup_002'],
            created_at: daysAgo(95),
            updated_at: daysAgo(2)
        },
        {
            id: 'proj_002',
            name: 'Community Center Construction',
            contract_number: 'PWD-BLD-2024-055',
            department: 'PWD - Buildings',
            location: 'Thirumangalam',
            start_date: daysAgo(20),
            end_date: daysAgo(-120),
            status: ProjectStatus.ACTIVE,
            contract_estimate: 4500000,
            total_length_km: 0,
            notes: 'Construction of G+1 community hall with dining area.',
            vendor_ids: ['ven_001', 'ven_005'],
            supervisor_ids: ['sup_003'],
            created_at: daysAgo(25),
            updated_at: daysAgo(5)
        },
        {
            id: 'proj_003',
            name: 'Rural Road Development - Package 4',
            contract_number: 'PMGSY-TN-2025-04',
            department: 'Rural Development Agency',
            location: 'Vadipatti',
            start_date: daysAgo(5),
            end_date: daysAgo(-60),
            status: ProjectStatus.ACTIVE,
            contract_estimate: 12000000,
            total_length_km: 4.2,
            notes: 'Laying of new bitumen road connecting 3 villages.',
            vendor_ids: ['ven_001', 'ven_003'],
            supervisor_ids: ['sup_002'],
            created_at: daysAgo(7),
            updated_at: daysAgo(1)
        },
        {
            id: 'proj_004',
            name: 'Urban Drainage System - Zone 4',
            contract_number: 'MC-DRN-2025-012',
            department: 'Municipal Corporation',
            location: 'Anna Nagar Main Road',
            start_date: daysAgo(30),
            end_date: daysAgo(-150),
            status: ProjectStatus.ACTIVE,
            contract_estimate: 8500000,
            total_length_km: 2.5,
            notes: 'Construction of storm water drains along main avenue.',
            vendor_ids: ['ven_001', 'ven_003', 'ven_004'],
            supervisor_ids: ['sup_001'],
            created_at: daysAgo(35),
            updated_at: daysAgo(5)
        },
        {
            id: 'proj_005',
            name: 'City Park Renovation - Phase 2',
            contract_number: 'MCP-PARK-2025-002',
            department: 'Madurai Corporation - Parks',
            location: 'Central Park, Madurai',
            start_date: daysAgo(10),
            end_date: daysAgo(-90),
            status: ProjectStatus.ACTIVE,
            contract_estimate: 5000000,
            total_length_km: 0,
            notes: 'Landscaping and pathway construction.',
            vendor_ids: ['ven_001', 'ven_005'],
            supervisor_ids: ['sup_003'],
            created_at: daysAgo(12),
            updated_at: daysAgo(2)
        }
    ],
    supervisors: [
        {
            id: 'sup_001',
            name: 'Kasi Viswanathan',
            phone: '9876543210',
            email: 'kasi.site@realtech.com',
            notes: 'Senior Site Engineer, expert in road works.',
            created_at: daysAgo(100),
            updated_at: daysAgo(100)
        },
        {
            id: 'sup_002',
            name: 'Ravi Kumar',
            phone: '9876543211',
            email: 'ravi.k@realtech.com',
            notes: 'Junior Engineer, handles billing.',
            created_at: daysAgo(100),
            updated_at: daysAgo(100)
        },
        {
            id: 'sup_003',
            name: 'Saravanan M',
            phone: '9876543212',
            email: 'saravanan@realtech.com',
            notes: 'Site Supervisor for building projects.',
            created_at: daysAgo(90),
            updated_at: daysAgo(90)
        }
    ],
    vendors: [
        {
            id: 'ven_001',
            vendor_name: 'UltraTech Cement Agency',
            contact_person: 'Mr. Narayanan',
            phone_number: '9988776655',
            service_type: 'Material Supplier',
            gst_number: '33AAAAA0000A1Z5',
            address: '12, Bypass Road, Madurai',
            email: 'sales@ultratch-madurai.com',
            created_at: daysAgo(100),
            updated_at: daysAgo(100)
        },
        {
            id: 'ven_002',
            vendor_name: 'Tata Steel Distributors',
            contact_person: 'Rajesh',
            phone_number: '9988776622',
            service_type: 'Material Supplier',
            gst_number: '33BBBBB1111B1Z6',
            address: 'Industrial Estate, Kappalur',
            created_at: daysAgo(100),
            updated_at: daysAgo(80)
        },
        {
            id: 'ven_003',
            vendor_name: 'JCB Rentals & Co',
            contact_person: 'David',
            phone_number: '9988776644',
            service_type: 'Equipment Rental',
            address: '45, Main Road, Madurai',
            created_at: daysAgo(100),
            updated_at: daysAgo(100)
        },
        {
            id: 'ven_004',
            vendor_name: 'Sand Lorry Association',
            contact_person: 'Murugan',
            phone_number: '9988776633',
            service_type: 'Vehicle Rental',
            notes: 'River sand and M-sand supply transport',
            created_at: daysAgo(100),
            updated_at: daysAgo(100)
        },
        {
            id: 'ven_005',
            vendor_name: 'Sri Krishna Blue Metals',
            contact_person: 'Kumar',
            phone_number: '9988776611',
            service_type: 'Material Supplier',
            address: 'Melur Quarry',
            created_at: daysAgo(100),
            updated_at: daysAgo(100)
        }
    ],
    material_master: [
        { id: 'mat_001', name: 'Cement (OPC 53)', default_unit: 'Bag', default_price: 380, reorder_threshold: 100, created_at: now, updated_at: now },
        { id: 'mat_002', name: 'River Sand', default_unit: 'Unit', default_price: 4500, reorder_threshold: 5, created_at: now, updated_at: now },
        { id: 'mat_003', name: 'Blue Metal 20mm', default_unit: 'Unit', default_price: 3200, reorder_threshold: 10, created_at: now, updated_at: now },
        { id: 'mat_004', name: 'Steel 12mm TMT', default_unit: 'Kg', default_price: 68, reorder_threshold: 500, created_at: now, updated_at: now },
        { id: 'mat_005', name: 'Fly Ash Bricks', default_unit: 'Nos', default_price: 7.5, reorder_threshold: 1000, created_at: now, updated_at: now }
    ],
    material_purchases: [
        // ... existing purchases
        {
            id: 'mp_001',
            project_id: 'proj_001',
            date: daysAgo(80),
            supplier_id: 'ven_005', // Blue Metals
            material_id: 'mat_003', // Jelly
            quantity: 100,
            unit: 'Unit',
            price_per_unit: 3100,
            total_price: 310000,
            vehicle_rent: 10000,
            other_charges: 0,
            total_expenses: 320000,
            notes: 'Base layer material',
            created_at: daysAgo(80),
            updated_at: daysAgo(80)
        },
        {
            id: 'mp_002',
            project_id: 'proj_001',
            date: daysAgo(75),
            supplier_id: 'ven_001', // Cement
            material_id: 'mat_001', // Cement
            quantity: 500,
            unit: 'Bag',
            price_per_unit: 370,
            total_price: 185000,
            vehicle_rent: 2500,
            other_charges: 1000, // Unloading
            total_expenses: 188500,
            created_at: daysAgo(75),
            updated_at: daysAgo(75)
        },
        // ... other existing purchases ...
        {
            id: 'mp_008',
            project_id: 'proj_005',
            date: daysAgo(8),
            supplier_id: 'ven_001', // Cement
            material_id: 'mat_001', // Cement
            quantity: 200,
            unit: 'Bag',
            price_per_unit: 380,
            total_price: 76000,
            vehicle_rent: 1500,
            other_charges: 500,
            total_expenses: 78000,
            notes: 'For pathway concreting',
            created_at: daysAgo(8),
            updated_at: daysAgo(8)
        }
    ],
    inventory_movements: [
        // ... existing movements
        { id: 'im_001', project_id: 'proj_001', material_id: 'mat_003', date: daysAgo(80), qty_in: 100, qty_out: 0, unit: 'Unit', reason: InventoryReason.PURCHASE, reference: 'mp_001', created_at: daysAgo(80) },
        { id: 'im_010', project_id: 'proj_005', material_id: 'mat_001', date: daysAgo(8), qty_in: 200, qty_out: 0, unit: 'Bag', reason: InventoryReason.PURCHASE, reference: 'mp_008', created_at: daysAgo(8) },
    ],
    ledgers: [
        // ... existing ledgers
        {
            id: 'led_001',
            project_id: 'proj_001',
            supervisor_id: 'sup_001',
            date: daysAgo(60),
            opening_balance: 0,
            credit: 50000,
            total_credit: 50000,
            expenses_total: 42000,
            cost: 0,
            closing_balance: 8000,
            status: LedgerStatus.APPROVED,
            created_by: 'admin',
            created_at: daysAgo(60),
            updated_at: daysAgo(60)
        },
        // ... other ledgers
        {
            id: 'led_008',
            project_id: 'proj_005',
            supervisor_id: 'sup_003',
            date: daysAgo(5),
            opening_balance: 0,
            credit: 20000,
            total_credit: 20000,
            expenses_total: 5000,
            cost: 0,
            closing_balance: 15000,
            status: LedgerStatus.APPROVED,
            created_by: 'admin',
            created_at: daysAgo(5),
            updated_at: daysAgo(5)
        }
    ],
    ledger_expenses: [
        // ... existing expenses
        { id: 'le_001', ledger_id: 'led_001', category: 'Labour', title: 'Weekly Labour Wages (10 head)', amount: 35000, date: daysAgo(60), created_at: daysAgo(60), updated_at: daysAgo(60) },
        { id: 'le_017', ledger_id: 'led_008', category: 'Labour', title: 'Gardener Wages', amount: 4000, date: daysAgo(5), created_at: daysAgo(5), updated_at: daysAgo(5) },
        { id: 'le_018', ledger_id: 'led_008', category: 'Food', title: 'Water & Snacks', amount: 1000, date: daysAgo(5), created_at: daysAgo(5), updated_at: daysAgo(5) }
    ],
    plant: [
        { id: 'plt_001', name: 'JCB 3DX', code: 'EQ-001', type: 'Backhoe Loader', owner: EquipmentOwner.COMPANY, cost_per_hour: 850, maintenance_interval_hours: 250, last_maintenance_hours: 0, created_at: now, updated_at: now },
        { id: 'plt_002', name: 'Road Roller', code: 'EQ-002', type: 'Compactor', owner: EquipmentOwner.COMPANY, cost_per_hour: 600, maintenance_interval_hours: 300, last_maintenance_hours: 0, created_at: now, updated_at: now },
        { id: 'plt_003', name: 'Generator 62KVA', code: 'EQ-003', type: 'Generator', owner: EquipmentOwner.VENDOR, vendor_id: 'ven_002', cost_per_hour: 450, maintenance_interval_hours: 0, last_maintenance_hours: 0, created_at: now, updated_at: now }
    ],
    plant_logs: [
        { id: 'plg_001', project_id: 'proj_001', plant_id: 'plt_001', date: daysAgo(60), start_reading: 1200, end_reading: 1208, total_hours: 8, cost_per_hour: 850, total_cost: 6800, created_at: daysAgo(60), updated_at: daysAgo(60) },
        { id: 'plg_007', project_id: 'proj_005', plant_id: 'plt_001', date: daysAgo(7), start_reading: 1230, end_reading: 1235, total_hours: 5, cost_per_hour: 850, total_cost: 4250, created_at: daysAgo(7), updated_at: daysAgo(7) }
    ],
    plant_expenses: [
        { id: 'pex_001', project_id: 'proj_001', date: daysAgo(55), particulars: 'JCB Hydraulic Oil Top-up', amount: 4500, details: 'Purchased from local shell bunk', created_at: daysAgo(55), updated_at: daysAgo(55) },
        { id: 'pex_002', project_id: 'proj_001', date: daysAgo(40), particulars: 'Roller Maintenance', amount: 2000, details: 'Greasing and general service', created_at: daysAgo(40), updated_at: daysAgo(40) },
        { id: 'pex_003', project_id: 'proj_003', date: daysAgo(4), particulars: 'Spare Part Replacement', amount: 8500, details: 'Bucket tooth replacement for JCB', created_at: daysAgo(4), updated_at: daysAgo(4) }
    ],
    vehicle_master: [
        { id: 'vm_001', name: 'Mahindra Tractor', reg_number: 'TN-59-AT-1234', owner_type: VehicleOwner.OWN, default_cost_per_hour: 400, created_at: now, updated_at: now },
        { id: 'vm_002', name: 'Bolero Camper', reg_number: 'TN-59-BC-5678', owner_type: VehicleOwner.OWN, default_cost_per_hour: 300, created_at: now, updated_at: now },
        { id: 'vm_003', name: 'Water Tanker', reg_number: 'TN-59-WT-9900', owner_type: VehicleOwner.OWN, default_cost_per_hour: 500, created_at: now, updated_at: now }
    ],
    vehicle_logs: [
        { id: 'vl_001', project_id: 'proj_001', vehicle_type: VehicleOwner.OWN, vehicle_id: 'vm_001', vehicle_name: 'TN-59-AT-1234', date: daysAgo(60), start_reading: 100, end_reading: 108, total_hours: 8, cost_per_hour: 400, total_cost: 3200, created_at: daysAgo(60), updated_at: daysAgo(60) },
        { id: 'vl_007', project_id: 'proj_005', vehicle_type: VehicleOwner.OWN, vehicle_id: 'vm_001', vehicle_name: 'TN-59-AT-1234', date: daysAgo(6), start_reading: 200, end_reading: 206, total_hours: 6, cost_per_hour: 400, total_cost: 2400, created_at: daysAgo(6), updated_at: daysAgo(6) }
    ],
    other_expenses: [
        { id: 'oe_001', project_id: 'proj_001', date: daysAgo(85), particulars: 'Ground Breaking Ceremony (Pooja)', category: 'Miscellaneous', amount: 25000, notes: 'VIP guests and catering', created_at: daysAgo(85), updated_at: daysAgo(85) },
        { id: 'oe_007', project_id: 'proj_005', date: daysAgo(9), particulars: 'Environmental Clearance', category: 'Legal', amount: 7500, notes: 'Green tribunal approval', created_at: daysAgo(9), updated_at: daysAgo(9) }
    ],
    bills: [
        {
            id: 'bill_001',
            project_id: 'proj_001',
            bill_number: 'RA-001',
            bill_type: 'R.A. Bill',
            bill_date: daysAgo(45),
            work_description: 'Earth work excavation completion - 3km stretch',
            bill_amount: 2500000,
            net_payable_amount: 2375000,
            deductions: [{id: 'ded_1', name: 'Retention (5%)', amount: 125000}],
            payment_status: BillStatus.PAID,
            payments: [{ id: 'bp_001', date: daysAgo(40), amount: 2375000, notes: 'Full settlement via RTGS' }],
            attachment_ids: ['att_003'],
            created_at: daysAgo(45),
            updated_at: daysAgo(40)
        },
        {
            id: 'bill_007',
            project_id: 'proj_005',
            bill_number: 'ADV-001',
            bill_type: 'R.A. Bill',
            bill_date: daysAgo(10),
            work_description: 'Mobilization Advance',
            bill_amount: 500000,
            net_payable_amount: 500000,
            deductions: [],
            payment_status: BillStatus.PAID,
            payments: [{ id: 'bp_003', date: daysAgo(8), amount: 500000, notes: 'Advance Payment Received' }],
            attachment_ids: [],
            created_at: daysAgo(10),
            updated_at: daysAgo(8)
        }
    ],
    commissions: [
        {
            id: 'com_001',
            project_id: 'proj_001',
            date: daysAgo(85),
            person_name: 'Mr. Suresh',
            role: 'Liaison Officer',
            commission_type: CommissionType.PERCENTAGE,
            description: 'Contract Awarding Facilitation (0.5%)',
            amount: 125000,
            status: CommissionStatus.PAID,
            paid_date: daysAgo(80),
            payment_mode: PaymentMode.BANK,
            created_at: daysAgo(85),
            updated_at: daysAgo(80)
        },
        {
            id: 'com_006',
            project_id: 'proj_005',
            date: daysAgo(9),
            person_name: 'Landscape Architect',
            role: 'Consultant',
            commission_type: CommissionType.FIXED,
            description: 'Initial Design Consultation Fee',
            amount: 25000,
            status: CommissionStatus.PAID,
            paid_date: daysAgo(9),
            payment_mode: PaymentMode.BANK,
            created_at: daysAgo(9),
            updated_at: daysAgo(9)
        }
    ],
    attachments: [
        // ... existing attachments
    ],
    ledger_expense_categories: INITIAL_LEDGER_EXPENSE_CATEGORIES,
    other_expense_categories: [...INITIAL_OTHER_EXPENSE_CATEGORIES, 'Legal', 'Rent', 'Safety'],
    audit_log: [],
    undo_redo_log: [],
    people: [],
};
