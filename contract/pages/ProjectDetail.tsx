import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Project, ProjectTab, GovAppStateHook, Ledger, MaterialPurchase, PlantLog, PlantExpense, VehicleLog, OtherExpense, GovPage, Bill, Commission, Attachment, MasterExpenseItem } from '../types';
import { formatCurrency } from '../../utils/formatters';
import { ProjectActionsFAB } from '../components/ProjectActionsFAB';
import { toast } from '../../utils/toast';

// Import tab components
import { ProjectOverview } from './project_tabs/ProjectOverview';
import { ProjectLedger } from './project_tabs/ProjectLedger';
import { ProjectMaterials } from './project_tabs/ProjectMaterials';
import { ProjectPlantEquipment } from './project_tabs/ProjectPlantEquipment';
import { ProjectPlantExpenses } from './project_tabs/ProjectPlantExpenses';
import { ProjectVehicles } from './project_tabs/ProjectVehicles';
import { ProjectOtherExpenses } from './project_tabs/ProjectOtherExpenses';
import { ProjectReports } from './project_tabs/ProjectReports';
import { ProjectBills } from './project_tabs/ProjectBills';
import { ProjectCommission } from './project_tabs/ProjectCommission';
import { ProjectPnl } from './project_tabs/ProjectPnl';

// Import Modals
import { LedgerModal } from '../components/LedgerModal';
import { MaterialModal } from '../components/MaterialModal';
import { PlantLogModal } from '../components/PlantLogModal';
import { PlantExpenseModal } from '../components/PlantExpenseModal';
import { VehicleLogModal } from '../components/VehicleLogModal';
import { OtherExpenseModal } from '../components/OtherExpenseModal';
import { BillModal } from '../components/BillModal';
import { BillPaymentModal } from '../components/BillPaymentModal';
import { CommissionModal } from '../components/CommissionModal';
import { DocumentUploadModal } from '../components/DocumentUploadModal';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal';

interface ProjectDetailProps {
    project: Project;
    onBack: () => void;
    appState: GovAppStateHook;
    setActivePage: (page: GovPage) => void;
    activeTab: ProjectTab;
    setActiveTab: (tab: ProjectTab) => void;
    onSubpageChange: (subpage: string | null) => void;
}

const TABS: ProjectTab[] = [
    'Overview',
    'Ledger',
    'Materials',
    'Plant / Equipment',
    'Plant Expense',
    'Vehicles',
    'Other Expenses',
    'Bills',
    'Commission',
    'Reports'
];

// Icons
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>;
const MenuIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>;

// Initial State for Filters
const initialFilterState = {
    ledger: { searchTerm: '', supervisorFilter: 'All', dateFilter: { start: '', end: '' }, amountFilter: { min: '', max: '' } },
    materials: { searchTerm: '', dateFilter: { start: '', end: '' }, supplierFilter: 'All', materialFilter: 'All', withVehicleRent: false },
    plant: { searchTerm: '', dateFilter: { start: '', end: '' }, equipmentFilter: 'All' },
    vehicles: { searchTerm: '', dateFilter: { start: '', end: '' }, ownerType: 'All' as any, costFilter: { min: '', max: '' } },
    bills: { searchTerm: '', dateFilter: { start: '', end: '' }, billType: 'All', statusFilter: 'All' as any },
    commission: { searchTerm: '', dateFilter: { start: '', end: '' }, statusFilter: 'All' as any },
    otherExpenses: { searchTerm: '', dateFilter: { start: '', end: '' }, categoryFilter: 'All', amountFilter: { min: '', max: '' } },
    documents: { searchTerm: '', categoryFilter: 'All', dateFilter: { start: '', end: '' } },
};

const initialSortState = {
    ledger: { key: 'date', order: 'desc' as const },
    materials: { key: 'date', order: 'desc' as const },
    plant: { key: 'date', order: 'desc' as const },
    vehicles: { key: 'date', order: 'desc' as const },
    bills: { key: 'bill_date', order: 'desc' as const },
    commission: { key: 'date', order: 'desc' as const },
    otherExpenses: { key: 'date', order: 'desc' as const },
    documents: { key: 'uploaded_at', order: 'desc' as const },
};

export const ProjectDetail: React.FC<ProjectDetailProps> = ({ project, onBack, appState, setActivePage, activeTab, setActiveTab, onSubpageChange }) => {
    // Modal States
    const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
    const [editingLedger, setEditingLedger] = useState<Ledger | null>(null);
    const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
    const [editingMaterial, setEditingMaterial] = useState<MaterialPurchase | null>(null);
    const [isPlantLogModalOpen, setIsPlantLogModalOpen] = useState(false);
    const [editingPlantLog, setEditingPlantLog] = useState<PlantLog | null>(null);
    const [isPlantExpenseModalOpen, setIsPlantExpenseModalOpen] = useState(false);
    const [editingPlantExpense, setEditingPlantExpense] = useState<PlantExpense | null>(null);
    const [isVehicleLogModalOpen, setIsVehicleLogModalOpen] = useState(false);
    const [editingVehicleLog, setEditingVehicleLog] = useState<VehicleLog | null>(null);
    const [isOtherExpenseModalOpen, setIsOtherExpenseModalOpen] = useState(false);
    const [editingOtherExpense, setEditingOtherExpense] = useState<OtherExpense | null>(null);
    const [isBillModalOpen, setIsBillModalOpen] = useState(false);
    const [editingBill, setEditingBill] = useState<Bill | null>(null);
    const [billForPayment, setBillForPayment] = useState<Bill | null>(null);
    const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);
    const [editingCommission, setEditingCommission] = useState<Commission | null>(null);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [editingDocument, setEditingDocument] = useState<Attachment | null>(null);
    const [previewingDocument, setPreviewingDocument] = useState<Attachment | null>(null);

    // Mobile States
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    // Filters & Sorts
    const [filters, setFilters] = useState(initialFilterState);
    const [sorts, setSorts] = useState(initialSortState);

    // Reset filters on project change
    useEffect(() => {
        setFilters(initialFilterState);
        setSorts(initialSortState);
    }, [project.id]);

    // Handlers
    const handleFilterChange = (tab: keyof typeof initialFilterState, newFilters: any) => setFilters(prev => ({ ...prev, [tab]: newFilters }));
    const handleSortChange = (tab: keyof typeof initialSortState, newSort: any) => setSorts(prev => ({ ...prev, [tab]: newSort }));

    // Edit Handler for Ledger items
    const handleEditExpenseItem = (item: MasterExpenseItem) => {
        if (!item.originalRef) { toast('Unable to edit this item.', 'error'); return; }
        switch (item.source) {
            case 'Site Ledger': setEditingLedger(item.originalRef); setIsLedgerModalOpen(true); break;
            case 'Material': setEditingMaterial(item.originalRef); setIsMaterialModalOpen(true); break;
            case 'Plant': setEditingPlantLog(item.originalRef); setIsPlantLogModalOpen(true); break;
            case 'Plant Expense': setEditingPlantExpense(item.originalRef); setIsPlantExpenseModalOpen(true); break;
            case 'Vehicle': setEditingVehicleLog(item.originalRef); setIsVehicleLogModalOpen(true); break;
            case 'Other': setEditingOtherExpense(item.originalRef); setIsOtherExpenseModalOpen(true); break;
            case 'Commission': setEditingCommission(item.originalRef); setIsCommissionModalOpen(true); break;
            default: toast('Edit not supported for this item type.', 'info');
        }
    };

    // Calculate Summary for Header
    const summary = useMemo(() => appState.getProjectFinancialSummary(project.id) || { totalExpenses: 0, allExpenses: 0, totalBilled: 0, totalReceived: 0, profit: 0, balance: 0, remainingBalance: 0, expensePercentage: 0, expenseBreakdown: {}, contract_estimate: 0 }, [project.id, appState.state]);

    // Content Renderer
    const renderTabContent = () => {
        switch (activeTab) {
            case 'Overview': return <ProjectOverview project={project} appState={appState} setActiveTab={setActiveTab} />;
            case 'Ledger': return <ProjectLedger project={project} appState={appState} onAddLedger={() => {setEditingLedger(null); setIsLedgerModalOpen(true);}} onEditLedger={(l) => {setEditingLedger(l); setIsLedgerModalOpen(true);}} filters={filters.ledger} sort={sorts.ledger} onFilterChange={(f) => handleFilterChange('ledger', f)} onSortChange={(s) => handleSortChange('ledger', s)} onEditItem={handleEditExpenseItem} />;
            case 'Materials': return <ProjectMaterials project={project} appState={appState} onAddMaterial={() => {setEditingMaterial(null); setIsMaterialModalOpen(true);}} onEditMaterial={(m) => {setEditingMaterial(m); setIsMaterialModalOpen(true);}} filters={filters.materials} sort={sorts.materials} onFilterChange={(f) => handleFilterChange('materials', f)} onSortChange={(s) => handleSortChange('materials', s)} />;
            case 'Plant / Equipment': return <ProjectPlantEquipment project={project} appState={appState} onAddLog={() => {setEditingPlantLog(null); setIsPlantLogModalOpen(true);}} onEditLog={(l) => {setEditingPlantLog(l); setIsPlantLogModalOpen(true);}} filters={filters.plant} sort={sorts.plant} onFilterChange={(f) => handleFilterChange('plant', f)} onSortChange={(s) => handleSortChange('plant', s)} />;
            case 'Plant Expense': return <ProjectPlantExpenses project={project} appState={appState} onAddExpense={() => {setEditingPlantExpense(null); setIsPlantExpenseModalOpen(true);}} onEditExpense={(e) => {setEditingPlantExpense(e); setIsPlantExpenseModalOpen(true);}} />;
            case 'Vehicles': return <ProjectVehicles project={project} appState={appState} onAddLog={() => {setEditingVehicleLog(null); setIsVehicleLogModalOpen(true);}} onEditLog={(l) => {setEditingVehicleLog(l); setIsVehicleLogModalOpen(true);}} filters={filters.vehicles} sort={sorts.vehicles} onFilterChange={(f) => handleFilterChange('vehicles', f)} onSortChange={(s) => handleSortChange('vehicles', s)} />;
            case 'Other Expenses': return <ProjectOtherExpenses project={project} appState={appState} onAddExpense={() => {setEditingOtherExpense(null); setIsOtherExpenseModalOpen(true);}} onEditExpense={(e) => {setEditingOtherExpense(e); setIsOtherExpenseModalOpen(true);}} filters={filters.otherExpenses} sort={sorts.otherExpenses} onFilterChange={(f) => handleFilterChange('otherExpenses', f)} onSortChange={(s) => handleSortChange('otherExpenses', s)} />;
            case 'Bills': return <ProjectBills project={project} appState={appState} onAddBill={() => {setEditingBill(null); setIsBillModalOpen(true);}} onEditBill={(b) => {setEditingBill(b); setIsBillModalOpen(true);}} onAddPayment={setBillForPayment} filters={filters.bills} sort={sorts.bills} onFilterChange={(f) => handleFilterChange('bills', f)} onSortChange={(s) => handleSortChange('bills', s)} />;
            case 'Commission': return <ProjectCommission project={project} appState={appState} onAddCommission={() => {setEditingCommission(null); setIsCommissionModalOpen(true);}} onEditCommission={(c) => {setEditingCommission(c); setIsCommissionModalOpen(true);}} filters={filters.commission} sort={sorts.commission} onFilterChange={(f) => handleFilterChange('commission', f)} onSortChange={(s) => handleSortChange('commission', s)} />;
            case 'Reports': return <ProjectReports project={project} appState={appState} />;
            default: return <ProjectOverview project={project} appState={appState} setActiveTab={setActiveTab} />;
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-background dark:bg-dark-background flex flex-col overflow-hidden">
            
            {/* 1. Sticky Header Optimized for Mobile */}
            <header className="flex-shrink-0 bg-background dark:bg-dark-background border-b border-gray-200 dark:border-gray-800 shadow-sm z-30">
                {/* Top Bar: Navigation & Project Info */}
                <div className="px-4 py-2.5 flex items-center justify-between min-h-[56px]">
                    <div className="flex items-center gap-3">
                        {/* Mobile Only: Top-Left Menu Button */}
                        <button 
                            onClick={() => setIsDrawerOpen(true)} 
                            className="md:hidden p-2 -ml-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gov-black dark:text-white transition-colors"
                        >
                            <MenuIcon />
                        </button>
                        
                        <button onClick={onBack} className="hidden md:block p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gov-grey dark:text-gray-400 transition-colors" title="Back to Projects">
                            <BackIcon />
                        </button>

                        <div className="min-w-0">
                            <h1 className="text-sm md:text-lg font-bold text-gov-black dark:text-white leading-tight truncate">
                                {project.name}
                            </h1>
                            <div className="text-[10px] md:text-xs text-gov-grey dark:text-gray-500 flex items-center gap-1.5 md:gap-2">
                                <span className="font-bold text-gov-orange uppercase">{activeTab}</span>
                                <span className="hidden sm:inline">• {project.location}</span>
                            </div>
                        </div>
                    </div>
                    
                    {/* Actions & Stats */}
                    <div className="flex items-center gap-2">
                        {/* Desktop Stats */}
                        <div className="hidden md:flex items-center gap-6 text-sm mr-4">
                            <div className="text-right">
                                <p className="text-xs text-gov-grey">Total Expenses</p>
                                <p className="font-mono font-bold text-gov-black dark:text-white">{formatCurrency(summary.totalExpenses)}</p>
                            </div>
                            <div className="h-8 w-px bg-gray-200 dark:bg-gray-800"></div>
                        </div>

                        {/* Back button for mobile instead of left side for easier thumb access */}
                        <button onClick={onBack} className="md:hidden p-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gov-grey dark:text-gray-400">
                            <BackIcon />
                        </button>
                    </div>
                </div>

                {/* Desktop Tab Navigation (Hidden on mobile ≤ 768px) */}
                <div className="hidden md:block px-2 overflow-x-auto no-scrollbar">
                    <div className="flex space-x-1 pb-1">
                        {TABS.map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                                    activeTab === tab
                                        ? 'bg-gov-orange/10 text-gov-orange'
                                        : 'text-gov-grey dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gov-black dark:hover:text-white'
                                }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* 2. Main Workspace Body - Vertical Scrolling on Mobile */}
            <main className="flex-1 overflow-y-auto bg-gray-50/50 dark:bg-black/20 scroll-smooth">
                <div className="min-h-full p-4 md:p-6 lg:p-8 max-w-[1920px] mx-auto flex flex-col">
                     <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="flex-1 flex flex-col"
                        >
                            {renderTabContent()}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </main>
            
            {/* Mobile Tab Drawer (Slide-in Panel) */}
            <AnimatePresence>
                {isDrawerOpen && (
                    <>
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsDrawerOpen(false)}
                            className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm md:hidden"
                        />
                        <motion.div 
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 left-0 w-[85%] max-w-xs bg-background dark:bg-dark-background z-[70] md:hidden flex flex-col shadow-2xl border-r border-gray-200 dark:border-gray-800"
                        >
                            <div className="p-6 border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20">
                                <h2 className="text-xl font-bold font-display text-gov-orange">Project Menu</h2>
                                <p className="text-xs text-gray-500 mt-1 truncate">{project.name}</p>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-3 py-6">
                                <nav className="space-y-1.5">
                                    {TABS.map(tab => (
                                        <button
                                            key={tab}
                                            onClick={() => {
                                                setActiveTab(tab);
                                                setIsDrawerOpen(false);
                                            }}
                                            className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl text-sm font-bold transition-all ${
                                                activeTab === tab
                                                    ? 'bg-gov-orange text-white shadow-lg shadow-gov-orange/30'
                                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/50'
                                            }`}
                                        >
                                            <span>{tab}</span>
                                            {activeTab === tab && (
                                                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                            )}
                                        </button>
                                    ))}
                                </nav>
                            </div>
                            
                            <div className="p-6 border-t border-gray-200 dark:border-gray-800 flex flex-col gap-3">
                                <button 
                                    onClick={onBack}
                                    className="w-full flex items-center justify-center gap-3 px-4 py-4 rounded-2xl text-sm font-bold text-gray-500 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                                >
                                    <BackIcon /> Close Project
                                </button>
                                <div className="text-[10px] text-center text-gray-400 uppercase font-bold tracking-widest opacity-50">
                                    Contract Works v1.0
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <ProjectActionsFAB 
                onAddLedger={() => {setEditingLedger(null); setIsLedgerModalOpen(true);}}
                onAddMaterial={() => {setEditingMaterial(null); setIsMaterialModalOpen(true);}}
                onAddVehicleLog={() => {setEditingVehicleLog(null); setIsVehicleLogModalOpen(true);}}
                onAddOtherExpense={() => {setEditingOtherExpense(null); setIsOtherExpenseModalOpen(true);}}
                onAddBill={() => {setEditingBill(null); setIsBillModalOpen(true);}}
                onAddCommission={() => {setEditingCommission(null); setIsCommissionModalOpen(true);}}
                onAddDocument={() => {setEditingDocument(null); setIsUploadModalOpen(true);}}
            />

            {/* Modals - Bottom Sheets logic implemented via Modal Component update */}
            {isLedgerModalOpen && <LedgerModal isOpen={isLedgerModalOpen} onClose={() => setIsLedgerModalOpen(false)} appState={appState} project={project} ledgerToEdit={editingLedger} setActivePage={setActivePage} />}
            {isMaterialModalOpen && <MaterialModal isOpen={isMaterialModalOpen} onClose={() => setIsMaterialModalOpen(false)} appState={appState} project={project} purchaseToEdit={editingMaterial} />}
            {isPlantLogModalOpen && <PlantLogModal isOpen={isPlantLogModalOpen} onClose={() => setIsPlantLogModalOpen(false)} appState={appState} project={project} logToEdit={editingPlantLog} />}
            {isPlantExpenseModalOpen && <PlantExpenseModal isOpen={isPlantExpenseModalOpen} onClose={() => setIsPlantExpenseModalOpen(false)} appState={appState} project={project} expenseToEdit={editingPlantExpense} />}
            {isVehicleLogModalOpen && <VehicleLogModal isOpen={isVehicleLogModalOpen} onClose={() => setIsVehicleLogModalOpen(false)} appState={appState} project={project} logToEdit={editingVehicleLog} />}
            {isOtherExpenseModalOpen && <OtherExpenseModal isOpen={isOtherExpenseModalOpen} onClose={() => setIsOtherExpenseModalOpen(false)} appState={appState} project={project} expenseToEdit={editingOtherExpense} />}
            {isBillModalOpen && <BillModal isOpen={isBillModalOpen} onClose={() => setIsBillModalOpen(false)} appState={appState} project={project} billToEdit={editingBill} />}
            {billForPayment && <BillPaymentModal isOpen={!!billForPayment} onClose={() => setBillForPayment(null)} appState={appState} bill={billForPayment} />}
            {isCommissionModalOpen && <CommissionModal isOpen={isCommissionModalOpen} onClose={() => setIsCommissionModalOpen(false)} appState={appState} project={project} commissionToEdit={editingCommission} />}
            {isUploadModalOpen && <DocumentUploadModal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)} appState={appState} project={project} documentToEdit={editingDocument} />}
            {previewingDocument && <DocumentPreviewModal isOpen={!!previewingDocument} onClose={() => setPreviewingDocument(null)} doc={previewingDocument} appState={appState} />}
        </div>
    );
};