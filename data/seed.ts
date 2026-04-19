import { AppState, Material, Vendor, Purchase, ProductionRun, Sale, Expense, OpeningStock, Recipe, PaymentStatus, Payment, VendorPayment, Worker, AttendanceRecord, AttendanceStatus, ProductionMaterialConsumption, CompanyProfile, WorkerGroup, WorkerAdvance, SalaryRecord, ActivityLogEntry, AssignedWorker, LabourType, AttendanceSource, Vehicle } from '../types';
import { INITIAL_MATERIALS, INITIAL_COMPANY_PROFILE, INITIAL_RECIPE, EXPENSE_CATEGORIES, INITIAL_OPENING_STOCK } from '../constants';

const toYYYYMMDD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Seed Data Declarations (using `let` to allow dynamic assignment)
export const seedMaterials: Material[] = INITIAL_MATERIALS;
export const seedRecipe: Recipe = INITIAL_RECIPE;
// Fix: Import INITIAL_OPENING_STOCK from constants
export const seedOpeningStock: OpeningStock = INITIAL_OPENING_STOCK; 
export const seedCompanyProfile: CompanyProfile = INITIAL_COMPANY_PROFILE;
export const seedCustomExpenseCategories: string[] = [];
export const seedDeletedDefaultCategories: string[] = [];

export let seedVendors: Vendor[] = []; // Declared as let
export let seedWorkerGroups: WorkerGroup[] = []; // Declared as let
export let seedWorkers: Worker[] = []; // Declared as let
export let seedPurchases: Purchase[] = []; // Declared as let
export let seedProductionRuns: ProductionRun[] = []; // Declared as let
export let seedSales: Sale[] = []; // Declared as let
export let seedExpenses: Expense[] = []; // Declared as let
export let seedAttendanceRecords: AttendanceRecord[] = []; // Declared as let
export let seedWorkerAdvances: WorkerAdvance[] = []; // Declared as let
export let seedSalaryRecords: SalaryRecord[] = []; // Declared as let
export let seedActivityLog: ActivityLogEntry[] = []; // Declared as let
// FIX: Added missing seedVehicles declaration
export let seedVehicles: Vehicle[] = [];


const generateDynamicData = () => {
    // Populate top-level `let` variables with dynamic data
    seedVendors = [
        { id: 'ven-1', name: 'Madurai Minerals', contactPerson: 'Ramesh', phone: '9876543210', email: 'maduraiminerals@gmail.com', address: 'Madurai' },
        { id: 'ven-2', name: 'Tamil Bricks', contactPerson: 'Karthik', phone: '9843215678', email: 'tamilbricks@gmail.com', address: 'Theni' },
        { id: 'ven-3', name: 'Muthu Traders', contactPerson: 'Arul', phone: '9898123456', email: 'muthutraders@gmail.com', address: 'Dindigul' },
        { id: 'ven-4', name: 'Ramco Distributors', contactPerson: 'Prabhu', phone: '9944556677', email: 'ramcodist@gmail.com', address: 'Madurai' },
        { id: 'ven-5', name: 'SR Transport', contactPerson: 'Ravi', phone: '8877665544', email: 'srtransport@gmail.com', address: 'Madurai' },
        { id: 'ven-6', name: 'JS Logistics', contactPerson: 'Sanjay', phone: '9988776655', email: 'jslogistics@gmail.com', address: 'Virudhunagar' },
        { id: 'ven-7', name: 'Subha Bricks', contactPerson: 'Murugan', phone: '9001234567', email: 'subhabricks@gmail.com', address: 'Madurai' },
        { id: 'ven-8', name: 'Meenakshi Cement', contactPerson: 'Kumar', phone: '9021123456', email: 'meenakshicement@gmail.com', address: 'Madurai' },
        { id: 'ven-9', name: 'Sri Traders', contactPerson: 'Nirmal', phone: '9345612378', email: 'sritraders@gmail.com', address: 'Sivagangai' },
        { id: 'ven-10', name: 'Devi Materials', contactPerson: 'Aravind', phone: '9812312345', email: 'devimaterials@gmail.com', address: 'Madurai' },
    ];
    const vendorIdMap = new Map(seedVendors.map(v => [v.name, v.id]));

    seedWorkerGroups = [
        { id: 'g-1', groupName: 'Standard Labour', salaryMode: 'REGULAR', dailyWage: 600, createdAt: new Date().toISOString() },
        { id: 'g-2', groupName: 'Piece Rate Moulders', salaryMode: 'PIECE_RATE', pieceRate: 2.0, pieceUnit: 'Brick', createdAt: new Date().toISOString() },
        { id: 'g-3', groupName: 'Loading Crew', salaryMode: 'PIECE_RATE', pieceRate: 0.1, pieceUnit: 'Brick', createdAt: new Date().toISOString() },
        { id: 'g-4', groupName: 'Supervisors', salaryMode: 'REGULAR', dailyWage: 1200, createdAt: new Date().toISOString() },
        { id: 'g-5', groupName: 'Packing Crew', salaryMode: 'PIECE_RATE', pieceRate: 0.05, pieceUnit: 'Brick', createdAt: new Date().toISOString() },
        { id: 'g-6', groupName: 'Maintenance', salaryMode: 'REGULAR', dailyWage: 800, createdAt: new Date().toISOString() },
    ];

    seedWorkers = [
        { id: 'w-1', workerId: 'W-001', name: 'Rajesh', mobile: '9988776655', address: '123 Main St', groupId: 'g-1', joiningDate: '2025-01-01', status: 'ACTIVE', openingAdvance: 5000, salaryMode: 'REGULAR', dailyWage: 600, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Labourer' },
        { id: 'w-2', workerId: 'W-002', name: 'Suresh', mobile: '9988776644', address: '456 Oak Ave', groupId: 'g-1', joiningDate: '2025-01-01', status: 'ACTIVE', openingAdvance: 2000, salaryMode: 'REGULAR', dailyWage: 600, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Labourer' },
        { id: 'w-3', workerId: 'W-003', name: 'Mani', mobile: '9988776633', address: '789 Pine Rd', groupId: 'g-2', joiningDate: '2025-01-01', status: 'ACTIVE', openingAdvance: 0, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 2.0, createdAt: new Date().toISOString(), designation: 'Moulder' },
        { id: 'w-4', workerId: 'W-004', name: 'Kumar', mobile: '9988776622', address: '101 Elm Blvd', groupId: 'g-1', joiningDate: '2025-01-01', status: 'ACTIVE', openingAdvance: 1500, salaryMode: 'REGULAR', dailyWage: 600, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Labourer' },
        { id: 'w-5', workerId: 'W-005', name: 'Ravi', mobile: '9988776611', address: '202 Bridge St', groupId: 'g-3', joiningDate: '2025-01-01', status: 'ACTIVE', openingAdvance: 1000, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 0.1, createdAt: new Date().toISOString(), designation: 'Loader' },
        { id: 'w-6', workerId: 'W-006', name: 'Selvam', mobile: '9988776600', address: '303 River Rd', groupId: 'g-3', joiningDate: '2025-01-01', status: 'ACTIVE', openingAdvance: 500, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 0.1, createdAt: new Date().toISOString(), designation: 'Loader' },
        { id: 'w-7', workerId: 'W-007', name: 'Priya', mobile: '9977665544', address: '300 Temple St', groupId: 'g-4', joiningDate: '2025-02-10', status: 'ACTIVE', openingAdvance: 3000, salaryMode: 'REGULAR', dailyWage: 1200, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Supervisor' },
        { id: 'w-8', workerId: 'W-008', name: 'Deepak', mobile: '9966554433', address: '400 Lake View', groupId: 'g-4', joiningDate: '2025-03-01', status: 'INACTIVE', openingAdvance: 0, salaryMode: 'REGULAR', dailyWage: 1200, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Supervisor' },
        { id: 'w-9', workerId: 'W-009', name: 'Kavitha', mobile: '9955443322', address: '500 Hill Rd', groupId: 'g-5', joiningDate: '2025-02-15', status: 'ACTIVE', openingAdvance: 800, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 0.05, createdAt: new Date().toISOString(), designation: 'Packer' },
        { id: 'w-10', workerId: 'W-010', name: 'Arun', mobile: '9944332211', address: '600 Garden St', groupId: 'g-5', joiningDate: '2025-03-20', status: 'ACTIVE', openingAdvance: 0, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 0.05, createdAt: new Date().toISOString(), designation: 'Packer' },
        { id: 'w-11', workerId: 'W-011', name: 'John', mobile: '9933221100', address: '700 Forest Ln', groupId: 'g-6', joiningDate: '2025-01-25', status: 'ACTIVE', openingAdvance: 1200, salaryMode: 'REGULAR', dailyWage: 800, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Technician' },
        { id: 'w-12', workerId: 'W-012', name: 'David', mobile: '9922110099', address: '800 Valley Dr', groupId: 'g-1', joiningDate: '2025-04-05', status: 'ACTIVE', openingAdvance: 750, salaryMode: 'REGULAR', dailyWage: 600, pieceRate: 0, createdAt: new Date().toISOString(), designation: 'Labourer' },
        { id: 'w-13', workerId: 'W-013', name: 'Lakshmi', mobile: '9911009988', address: '900 Riverwalk', groupId: 'g-2', joiningDate: '2025-03-10', status: 'ACTIVE', openingAdvance: 0, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 2.0, createdAt: new Date().toISOString(), designation: 'Moulder' },
        { id: 'w-14', workerId: 'W-014', name: 'Ganesh', mobile: '9900998877', address: '1000 Sunset Blvd', groupId: 'g-3', joiningDate: '2025-04-22', status: 'INACTIVE', openingAdvance: 200, salaryMode: 'PIECE_RATE', dailyWage: 0, pieceRate: 0.1, createdAt: new Date().toISOString(), designation: 'Loader' },
    ];
    const workerIdMap = new Map(seedWorkers.map(w => [w.name, w.id]));


    // Generate dynamic data
    const purchaseData = [
        { date: '2025-10-01', material: 'White Ash', quantity: 2000, amount: 1000, vendor: 'Madurai Minerals' },
        { date: '2025-10-02', material: 'Red Ash', quantity: 1000, amount: 550, vendor: 'Tamil Bricks' },
        { date: '2025-10-03', material: 'Dust', quantity: 3000, amount: 2700, vendor: 'Muthu Traders' },
        { date: '2025-10-04', material: 'M.Sand W', quantity: 2000, amount: 700, vendor: 'Muthu Traders' },
        { date: '2025-10-05', material: 'Cement', quantity: 2500, amount: 17500, vendor: 'Ramco Distributors' },
        { date: '2025-10-08', material: 'Dust', quantity: 2000, amount: 2000, vendor: 'Muthu Traders' },
        { date: '2025-10-09', material: 'Red Ash', quantity: 1500, amount: 900, vendor: 'Tamil Bricks' },
        { date: '2025-10-10', material: 'White Ash', quantity: 3000, amount: 1650, vendor: 'Madurai Minerals' },
        { date: '2025-10-11', material: 'M.Sand W', quantity: 1500, amount: 600, vendor: 'Muthu Traders' },
        { date: '2025-10-13', material: 'Cement', quantity: 3000, amount: 21750, vendor: 'Ramco Distributors' },
    ];
    
    const productionData = [
        { id: 'prod-1', date: '2025-10-05', bricksProduced: 8000 },
        { id: 'prod-2', date: '2025-10-06', bricksProduced: 10000 },
        { id: 'prod-3', date: '2025-10-07', bricksProduced: 12000, assignedWorkers: [{ worker_id: 'w-1', worker_name: 'Rajesh', group_id: 'g-1', group_name: 'Standard Labour' }] }, // Example assignment
        { id: 'prod-4', date: '2025-10-09', bricksProduced: 9000 },
        { id: 'prod-5', date: '2025-10-10', bricksProduced: 15000, assignedWorkers: [{ worker_id: 'w-1', worker_name: 'Rajesh', group_id: 'g-1', group_name: 'Standard Labour' }, { worker_id: 'w-2', worker_name: 'Suresh', group_id: 'g-1', group_name: 'Standard Labour' }] }, // Example assignment
        { id: 'prod-6', date: '2025-10-11', bricksProduced: 8000 },
        { id: 'prod-7', date: '2025-10-13', bricksProduced: 10000 },
        { id: 'prod-8', date: '2025-10-15', bricksProduced: 11000 },
        { id: 'prod-9', date: '2025-10-17', bricksProduced: 13000 },
        { id: 'prod-10', date: '2025-10-19', bricksProduced: 9000 },
        { id: 'prod-11', date: '2025-10-21', bricksProduced: 7000, assignedWorkers: [{ worker_id: 'w-9', worker_name: 'Kavitha', group_id: 'g-5', group_name: 'Packing Crew' }] },
        { id: 'prod-12', date: '2025-10-22', bricksProduced: 9500, assignedWorkers: [{ worker_id: 'w-10', worker_name: 'Arun', group_id: 'g-5', group_name: 'Packing Crew' }] },
    ];
    
    const salesData: Omit<Sale, 'id' | 'cogs' | 'materialCogs' | 'overheadCogs'>[] = [
      { date: '2025-10-07', particulars: 'Royal Constructions', billNo: 'B001', bricksSold: 5000, pricePerBrick: 3, amount: 15000, paymentStatus: 'Paid', payments: [{id: 'p1', date: '2025-10-07', amount: 15000, mode: 'Cash'}], labourType: 'Loading' as LabourType, pieceRate: 0.1, assignedWorkers: [{ worker_id: 'w-5', worker_name: 'Ravi', group_id: 'g-3', group_name: 'Loading Crew' }] },
      { date: '2025-10-08', particulars: 'Shree Builders', billNo: 'B002', bricksSold: 6000, pricePerBrick: 3.1, amount: 18600, paymentStatus: 'Paid', payments: [{id: 'p2', date: '2025-10-08', amount: 18600, mode: 'Bank Transfer'}] },
      { date: '2025-10-10', particulars: 'Green Homes', billNo: 'B003', bricksSold: 8000, pricePerBrick: 3, amount: 24000, paymentStatus: 'Unpaid', payments: [] , labourType: 'Loading & Unloading' as LabourType, pieceRate: 0.2, assignedWorkers: [{ worker_id: 'w-5', worker_name: 'Ravi', group_id: 'g-3', group_name: 'Loading Crew' }, { worker_id: 'w-6', worker_name: 'Selvam', group_id: 'g-3', group_name: 'Loading Crew' }] },
      { date: '2025-10-11', particulars: 'Elite Constructions', billNo: 'B004', bricksSold: 4000, pricePerBrick: 3.2, amount: 12800, paymentStatus: 'Paid', payments: [{id: 'p4', date: '2025-10-11', amount: 12800, mode: 'Cash'}] },
      { date: '2025-10-12', particulars: 'Star Bricks', billNo: 'B005', bricksSold: 7000, pricePerBrick: 3, amount: 21000, paymentStatus: 'Paid', payments: [{id: 'p5', date: '2025-10-12', amount: 21000, mode: 'UPI'}] },
      { date: '2025-10-14', particulars: 'ABC Constructions', billNo: 'B006', bricksSold: 9000, pricePerBrick: 3.15, amount: 28350, paymentStatus: 'Unpaid', payments: [] },
      { date: '2025-10-16', particulars: 'Golden Estates', billNo: 'B007', bricksSold: 5000, pricePerBrick: 3.1, amount: 15500, paymentStatus: 'Paid', payments: [{id: 'p7', date: '2025-10-16', amount: 15500, mode: 'Cash'}] },
      { date: '2025-10-18', particulars: 'Urban Constructions', billNo: 'B008', bricksSold: 10000, pricePerBrick: 3.25, amount: 32500, paymentStatus: 'Partially Paid', payments: [{id: 'p8', date: '2025-10-18', amount: 16250, mode: 'Bank Transfer'}] },
      { date: '2025-10-19', particulars: 'Sunrise Promoters', billNo: 'B009', bricksSold: 6000, pricePerBrick: 3.2, amount: 19200, paymentStatus: 'Paid', payments: [{id: 'p9', date: '2025-10-19', amount: 19200, mode: 'Cash'}] },
      { date: '2025-10-20', particulars: 'Smart Infra', billNo: 'B010', bricksSold: 8000, pricePerBrick: 3.3, amount: 26400, paymentStatus: 'Unpaid', payments: [] },
      { date: '2025-10-23', particulars: 'Mega Projects', billNo: 'B011', bricksSold: 4500, pricePerBrick: 3.0, amount: 13500, paymentStatus: 'Paid', payments: [{id: 'p10', date: '2025-10-23', amount: 13500, mode: 'Cash'}], labourType: 'Loading' as LabourType, pieceRate: 0.1, assignedWorkers: [{ worker_id: 'w-12', worker_name: 'David', group_id: 'g-1', group_name: 'Standard Labour' }] },
    ];

    // FIX: Initialized seedVehicles
    seedVehicles = [
        { id: 'veh-1', vehicleNumber: 'TN 58 AB 1234', vehicleType: 'Lorry', ownerName: 'Self' },
        { id: 'veh-2', vehicleNumber: 'TN 59 CD 5678', vehicleType: 'Tractor', ownerName: 'Muthu' },
    ];

    const allEvents = [
        ...purchaseData.map(p => ({ ...p, type: 'purchase' as const })),
        ...productionData.map(p => ({ ...p, type: 'production' as const })),
        // Fix: Explicitly cast status to AttendanceStatus and source to AttendanceSource when creating temporary objects
        ...salesData.map((s, i) => ({ ...s, id: `sale-${i + 1}`, type: 'sale' as const })),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const materialLedgers: Record<Material, { totalQuantity: number, totalValue: number, avgCost: number }> = {
        'White Ash': { totalQuantity: 0, totalValue: 0, avgCost: 0 },
        'Red Ash': { totalQuantity: 0, totalValue: 0, avgCost: 0 },
        'Dust': { totalQuantity: 0, totalValue: 0, avgCost: 0 },
        'M.Sand W': { totalQuantity: 0, totalValue: 0, avgCost: 0 },
        'Cement': { totalQuantity: 0, totalValue: 0, avgCost: 0 },
    };

    let finishedGoodsLedger = { quantity: 0, value: 0, avgCost: 0 };

    const dynamicPurchases: Purchase[] = [];
    const dynamicProductionRuns: ProductionRun[] = [];
    const dynamicSales: Sale[] = [];
    const dynamicAttendanceRecords: AttendanceRecord[] = [];

    const attendanceRecordsMap = new Map<string, AttendanceRecord>(); // Key: workerId|date

    allEvents.forEach((event, index) => {
        if (event.type === 'purchase') {
            const p = event as typeof purchaseData[0];
            const purchase: Purchase = {
                id: `pur-${index}`,
                date: p.date,
                material: p.material,
                quantity: p.quantity,
                amount: p.amount,
                vendorId: vendorIdMap.get(p.vendor),
                paymentStatus: 'Unpaid',
                payments: []
            };
            dynamicPurchases.push(purchase);
            
            const ledger = materialLedgers[purchase.material];
            ledger.totalQuantity += purchase.quantity;
            ledger.totalValue += purchase.amount;
            ledger.avgCost = ledger.totalQuantity > 0 ? ledger.totalValue / ledger.totalQuantity : 0;
        } else if (event.type === 'production') {
            const p = event as typeof productionData[0];
            const materialConsumption: Record<Material, ProductionMaterialConsumption> = {} as any;
            let totalMaterialCost = 0;

            for (const mat of INITIAL_MATERIALS) {
                const required = seedRecipe[mat] * p.bricksProduced;
                const ledger = materialLedgers[mat];
                const costOfUsage = required * ledger.avgCost;
                totalMaterialCost += costOfUsage;
                
                ledger.totalQuantity -= required;
                ledger.totalValue -= costOfUsage;
            }

            // Assign workers to some production runs for demo purposes
            let assignedWorkers: AssignedWorker[] = p.assignedWorkers || []; // Use assignedWorkers from data

            const newRun: ProductionRun = {
                id: p.id || `prod-${index}`,
                date: p.date,
                bricksProduced: p.bricksProduced,
                recipeUsed: seedRecipe,
                materialConsumption,
                totalMaterialCost,
                assignedWorkers: assignedWorkers // Include assigned workers
            };
            dynamicProductionRuns.push(newRun);

            // AUTO-GENERATE ATTENDANCE FOR PRODUCTION
            newRun.assignedWorkers?.forEach(worker => {
                const key = `${worker.worker_id}|${newRun.date}`;
                // Fix: Explicitly cast "Present" to AttendanceStatus and "Production" to AttendanceSource
                if (!attendanceRecordsMap.has(key) || attendanceRecordsMap.get(key)?.source === 'System' as AttendanceSource) {
                    attendanceRecordsMap.set(key, {
                        id: `att-prod-${newRun.id}-${worker.worker_id}`,
                        workerId: worker.worker_id,
                        date: newRun.date,
                        status: 'Present' as AttendanceStatus, 
                        source: 'Production' as AttendanceSource,
                        sourceRefId: newRun.id,
                        notes: `Assigned to production run #${newRun.id.slice(0,8)}`,
                    });
                }
            });

            finishedGoodsLedger.quantity += p.bricksProduced;
            finishedGoodsLedger.value += totalMaterialCost;
            finishedGoodsLedger.avgCost = finishedGoodsLedger.quantity > 0 ? finishedGoodsLedger.value / finishedGoodsLedger.quantity : 0;
        } else if (event.type === 'sale') {
            const s = event as Sale;
            const bricksSold = s.bricksSold || 0;
            const cogs = bricksSold * finishedGoodsLedger.avgCost;
            
            dynamicSales.push({ ...s, cogs });

            // AUTO-GENERATE ATTENDANCE FOR SALES (if labour involved)
            if (s.labourType !== 'Nil') {
                s.assignedWorkers?.forEach(worker => {
                    const key = `${worker.worker_id}|${s.date}`;
                    // Fix: Explicitly cast "Present" to AttendanceStatus and "Sales" to AttendanceSource
                    if (!attendanceRecordsMap.has(key) || attendanceRecordsMap.get(key)?.source === 'System' as AttendanceSource) {
                         attendanceRecordsMap.set(key, {
                            id: `att-sale-${s.id.slice(0,8)}-${worker.worker_id}`,
                            workerId: worker.worker_id,
                            date: s.date,
                            status: 'Present' as AttendanceStatus,
                            source: 'Sales' as AttendanceSource,
                            sourceRefId: s.id,
                            notes: `Assigned to sale #${s.billNo}`,
                        });
                    }
                });
            }

            finishedGoodsLedger.quantity -= bricksSold;
            finishedGoodsLedger.value -= cogs;
        }
    });
    
    seedPurchases = dynamicPurchases; // Assign to top-level let
    seedProductionRuns = dynamicProductionRuns; // Assign to top-level let
    seedSales = dynamicSales; // Assign to top-level let

    seedExpenses = [
      { id: 'exp-1', date: '2025-10-01', category: 'Workers Salary', title: 'October Week 1', amount: 8000, notes: 'Weekly wages' },
      { id: 'exp-2', date: '2025-10-03', category: 'Current Bill', title: 'EB Reading', amount: 2500, notes: 'Factory usage' },
      { id: 'exp-3', date: '2025-10-04', category: 'Snacks', title: 'Tea & Snacks', amount: 700, notes: 'Staff refreshment' },
      { id: 'exp-4', date: '2025-10-05', category: 'Lorry Rent', title: 'Sand Transport', amount: 2000, notes: 'Local lorry' },
      { id: 'exp-5', date: '2025-10-08', category: 'Worker’s Transport Fare', title: 'Auto Charges', amount: 900, notes: 'Pickup from town' },
      { id: 'exp-6', date: '2025-10-10', category: 'Others', title: 'Loading Charges', amount: 1500, notes: 'Casual workers' },
      { id: 'exp-7', date: '2025-10-12', category: 'Current Bill', title: 'Power Supply', amount: 2800, notes: 'Regular EB' },
      { id: 'exp-8', date: '2025-10-15', category: 'Workers Salary', title: 'October Week 2', amount: 8000, notes: 'Weekly wages' },
      { id: 'exp-9', date: '2025-10-17', category: 'Lorry Drivers Salary', title: 'Driver Wages', amount: 2200, notes: 'Delivery run' },
      { id: 'exp-10', date: '2025-10-20', category: 'Brick Damage', title: 'Broken Bricks', amount: 3000, notes: 'Rejected batch' },
    ];
    
    seedAttendanceRecords = [
      { id: 'att-manual-1', date: '2025-10-01', workerId: workerIdMap.get('Rajesh')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-2', date: '2025-10-01', workerId: workerIdMap.get('Suresh')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-3', date: '2025-10-01', workerId: workerIdMap.get('Mani')!, status: 'Absent', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-4', date: '2025-10-01', workerId: workerIdMap.get('Kumar')!, status: 'Half Day', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-5', date: '2025-10-02', workerId: workerIdMap.get('Rajesh')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-6', date: '2025-10-02', workerId: workerIdMap.get('Suresh')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-7', date: '2025-10-02', workerId: workerIdMap.get('Mani')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-8', date: '2025-10-02', workerId: workerIdMap.get('Kumar')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-9', date: '2025-10-03', workerId: workerIdMap.get('Rajesh')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-10', date: '2025-10-03', workerId: workerIdMap.get('Suresh')!, status: 'Half Day', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-11', date: '2025-10-21', workerId: workerIdMap.get('Priya')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-12', date: '2025-10-21', workerId: workerIdMap.get('Kavitha')!, status: 'Load', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-13', date: '2025-10-22', workerId: workerIdMap.get('John')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-14', date: '2025-10-23', workerId: workerIdMap.get('David')!, status: 'Present', source: 'Manual', sourceRefId: null },
      { id: 'att-manual-15', date: '2025-10-23', workerId: workerIdMap.get('Lakshmi')!, status: 'Present', source: 'Manual', sourceRefId: null },
      // Add auto-generated records from map
      ...Array.from(attendanceRecordsMap.values())
    ].filter((rec, index, self) => 
        index === self.findIndex((r) => (
            r.workerId === rec.workerId && r.date === rec.date && r.source === rec.source && r.sourceRefId === rec.sourceRefId
        ))
    ) as AttendanceRecord[]; // Fix: Explicitly cast the entire array to AttendanceRecord[] to satisfy the type.

    seedWorkerAdvances = [
        { id: 'adv-1', workerId: 'w-1', date: '2025-09-25', amount: 5000, notes: 'Opening Advance' },
        { id: 'adv-2', workerId: 'w-2', date: '2025-10-05', amount: 1000, notes: 'Emergency' },
        { id: 'adv-3', workerId: 'w-7', date: '2025-02-15', amount: 1500, notes: 'Travel advance' },
        { id: 'adv-4', workerId: 'w-9', date: '2025-03-01', amount: 500, notes: 'Minor expense' },
        { id: 'adv-5', workerId: 'w-11', date: '2025-02-01', amount: 1000, notes: 'Tool purchase' },
        { id: 'adv-6', workerId: 'w-12', date: '2025-04-10', amount: 300, notes: 'Daily advance' },
    ];

    seedSalaryRecords = [
      // FIX: Added gross_salary property to match SalaryRecord interface
      { id: 'sal-1', worker_id: 'w-1', date: '2025-10-07', gross_salary: 7000, salary: 6000, advance_deducted: 1000, workers: { name: 'Rajesh', designation: 'Labourer' } },
      { id: 'sal-2', worker_id: 'w-2', date: '2025-10-07', gross_salary: 6500, salary: 6000, advance_deducted: 500, workers: { name: 'Suresh', designation: 'Labourer' } },
      { id: 'sal-3', worker_id: 'w-3', date: '2025-10-07', gross_salary: 8000, salary: 8000, advance_deducted: 0, workers: { name: 'Mani', designation: 'Moulder' } },
      { id: 'sal-4', worker_id: 'w-7', date: '2025-03-01', gross_salary: 12000, salary: 10500, advance_deducted: 1500, workers: { name: 'Priya', designation: 'Supervisor' } },
      { id: 'sal-5', worker_id: 'w-9', date: '2025-03-05', gross_salary: 7000, salary: 6500, advance_deducted: 500, workers: { name: 'Kavitha', designation: 'Packer' } },
    ];

    // Placeholder for activity log (not dynamically generated for seed)
    seedActivityLog = [
        { id: 'act-1', timestamp: new Date().toISOString(), type: 'System', description: 'Application started in demo mode.', details: {} }
    ];
};

// Call to generate and populate dynamic data
generateDynamicData();

// Central AppState seed for `loadSeedData` and initial `useAppState` state
// FIX: This ensures `seedData` matches the `AppState` type completely.
export const fullSeedAppState: AppState = {
    materials: seedMaterials,
    recipe: seedRecipe,
    openingStock: seedOpeningStock,
    purchases: seedPurchases,
    productionRuns: seedProductionRuns,
    sales: seedSales,
    expenses: seedExpenses,
    vendors: seedVendors,
    vendorPayments: [],
    workers: seedWorkers,
    workerGroups: seedWorkerGroups,
    workerAdvances: seedWorkerAdvances,
    attendanceRecords: seedAttendanceRecords,
    salaryRecords: seedSalaryRecords,
    activityLog: seedActivityLog,
    customExpenseCategories: [],
    deletedDefaultCategories: [],
    // FIX: Added missing vehicles property
    vehicles: seedVehicles,
    settings: {
        companyProfile: seedCompanyProfile,
        openingBrickStock: 0,
        openingBrickValue: 0,
    }
};

// Export the full seed for direct use
export default fullSeedAppState;