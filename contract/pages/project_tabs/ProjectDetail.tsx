import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Project, ProjectTab, GovAppStateHook, Ledger, MaterialPurchase, PlantLog, VehicleLog, OtherExpense, GovPage, Bill, BillPayment, Commission, BillStatus, CommissionStatus, Attachment, VehicleOwner } from '../../types';
import { ProjectDetailHeader } from '../../components/ProjectDetailHeader';

// Import tab components
import { ProjectOverview } from './ProjectOverview';
import { ProjectLedger } from './ProjectLedger';
import { ProjectMaterials } from './ProjectMaterials';
import { ProjectPlantEquipment } from './ProjectPlantEquipment';
import { ProjectVehicles } from './ProjectVehicles';
import { ProjectOtherExpenses } from './ProjectOtherExpenses';
import { ProjectReports } from './ProjectReports';
import { ProjectPnl } from './ProjectPnl';
import { ProjectBills } from './ProjectBills';
import { ProjectCommission } from './ProjectCommission';
import { LedgerModal } from '../../components/LedgerModal';
import { MaterialModal } from '../../components/MaterialModal';
import { PlantLogModal } from '../../components/PlantLogModal';
import { VehicleLogModal } from '../../components/VehicleLogModal';
import { OtherExpenseModal } from '../../components/OtherExpenseModal';
import { BillModal } from '../../components/BillModal';
import { BillPaymentModal } from '../../components/BillPaymentModal';
import { CommissionModal } from '../../components/CommissionModal';
import { DocumentUploadModal } from '../../components/DocumentUploadModal';
import { DocumentPreviewModal } from '../../components/DocumentPreviewModal';
import { ProgressBar } from '../../components/ProgressBar';
import { useCountUp } from '../../../hooks/useCountUp';
import { formatCurrency } from '../../../utils/formatters';

interface ProjectDetailProps {
    project: Project;
    onBack: () => void;
    appState: GovAppStateHook;
    setActivePage: (page: GovPage) => void;
    activeTab: ProjectTab;
    setActiveTab: (tab: ProjectTab) => void;
    onSubpageChange: (subpage: string | null) => void;
}

const TABS: ProjectTab[] = ['Overview', 'Ledger', 'Materials', 'Plant / Equipment', 'Vehicles', 'Other Expenses', 'Bills', 'Commission', 'Reports', 'Profit & Loss'];

const SummaryCard: React.FC<{ title: string; value: number; icon: string; className?: string; isCurrency?: boolean }> = ({ title, value, icon, className = '', isCurrency = true }) => {
    const animatedValue = useCountUp(value, 1000);
    return (
        <div className={`p-4 rounded-lg flex items-center gap-4 ${className}`}>
            <div className="text-3xl">{icon}</div>
            <div>
                <div className="text-sm text-gray-200">{title}</div>
                <div className="text-2xl font-bold font-mono">
                    {isCurrency ? formatCurrency(animatedValue) : animatedValue}
                </div>
            </div>
        </div>
    );
};

const ProjectSummaryBar: React.FC<{ project: Project; appState: GovAppStateHook }> = ({ project, appState }) => {
    const { getProjectFinancialSummary } = appState;
    const summary = getProjectFinancialSummary(project.id) || { contract_estimate: 0, remainingBalance: 0, totalExpenses: 0, expensePercentage: 0, allExpenses: 0, profit: 0 };

    const remainingPercentage = summary.contract_estimate > 0 ? (summary.remainingBalance / summary.contract_estimate) * 100 : 100;
    
    let balanceColorClass = 'bg-green-600/80';
    let balanceGlowClass = 'hover:shadow-[0_0_20px_rgba(74,222,128,0.6)]';
    if (remainingPercentage < 25) {
        balanceColorClass = 'bg-red-600/80';
        balanceGlowClass = 'hover:shadow-[0_0_20px_rgba(248,113,113,0.6)]';
    } else if (remainingPercentage < 50) {
        balanceColorClass = 'bg-orange-500/80';
        balanceGlowClass = 'hover:shadow-[0_0_20px_rgba(251,191,36,0.6)]';
    }

    return (
        <div>
            <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="bg-gray-800 dark:bg-black/60 text-white rounded-2xl shadow-2xl border border-gray-700 dark:border-gray-800 backdrop-blur-lg"
            >
                <div className="grid grid-cols-1 md:grid-cols-3">
                    <SummaryCard title="Contract Estimate" value={summary.contract_estimate} icon="🧾" className="bg-gray-700/50 rounded-tl-2xl rounded-tr-2xl md:rounded-tr-none md:rounded-l-2xl transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(107,114,128,0.5)]" />
                    <SummaryCard title="Total Expenses" value={summary.totalExpenses} icon="💸" className="bg-gray-700/30 transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(107,114,128,0.5)]" />
                    <SummaryCard title="Remaining Balance" value={summary.remainingBalance} icon="💰" className={`${balanceColorClass} rounded-bl-2xl rounded-br-2xl md:rounded-bl-none md:rounded-r-2xl transition-shadow duration-300 ${balanceGlowClass}`} />
                </div>
                <div className="p-4">
                    <ProgressBar value={summary.expensePercentage} />
                    <div className="flex justify-between text-xs text-gray-300 mt-1">
                        <span>{summary.expensePercentage.toFixed(1)}% Budget Used</span>
                        <span>{formatCurrency(summary.remainingBalance)} Remaining ({remainingPercentage.toFixed(1)}%)</span>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};


// State definitions for filters and sorting
const initialFilterState = {
    ledger: { searchTerm: '', supervisorFilter: 'All', dateFilter: { start: '', end: '' }, amountFilter: { min: '', max: '' } },
    materials: { searchTerm: '', dateFilter: { start: '', end: '' }, supplierFilter: 'All', materialFilter: 'All', withVehicleRent: false },
    plant: { searchTerm: '', dateFilter: { start: '', end: '' }, equipmentFilter: 'All' },
    vehicles: { searchTerm: '', dateFilter: { start: '', end: '' }, ownerType: 'All' as 'All' | VehicleOwner, costFilter: { min: '', max: '' } },
    bills: { searchTerm: '', dateFilter: { start: '', end: '' }, billType: 'All', statusFilter: 'All' as BillStatus | 'All' },
    commission: { searchTerm: '', dateFilter: { start: '', end: '' }, statusFilter: 'All' as CommissionStatus | 'All' },
    otherExpenses: { searchTerm: '', dateFilter: { start: '', end: '' }, categoryFilter: 'All', amountFilter: { min: '', max: '' } },
    vendors: { searchTerm: '', serviceFilter: 'All' },
    supervisors: { searchTerm: '' },
    documents: { searchTerm: '', categoryFilter: 'All', dateFilter: { start: '', end: '' } },
};

const initialSortState = {
    ledger: { key: 'date', order: 'desc' as 'asc' | 'desc' },
    materials: { key: 'date', order: 'desc' as 'asc' | 'desc' },
    plant: { key: 'date', order: 'desc' as 'asc' | 'desc' },
    vehicles: { key: 'date', order: 'desc' as 'asc' | 'desc' },
    bills: { key: 'bill_date', order: 'desc' as 'asc' | 'desc' },
    commission: { key: 'date', order: 'desc' as 'asc' | 'desc' },
    otherExpenses: { key: 'date', order: 'desc' as 'asc' | 'desc' },
    vendors: { key: 'vendor_name', order: 'asc' as 'asc' | 'desc' },
    supervisors: { key: 'name', order: 'asc' as 'asc' | 'desc' },
    documents: { key: 'uploaded_at', order: 'desc' as 'asc' | 'desc' },
};

export const ProjectDetail: React.FC<ProjectDetailProps> = ({ project, onBack, appState, setActivePage, activeTab, setActiveTab, onSubpageChange }) => {
    
    // States for modals
    const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
    const [editingLedger, setEditingLedger] = useState<Ledger | null>(null);

    const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
    const [editingMaterial, setEditingMaterial] = useState<MaterialPurchase | null>(null);

    const [isPlantLogModalOpen, setIsPlantLogModalOpen] = useState(false);
    const [editingPlantLog, setEditingPlantLog] = useState<PlantLog | null>(null);
    
    const [isVehicleLogModalOpen, setIsVehicleLogModalOpen] = useState(false);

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

    // State for persistent filters and sorting
    const [filters, setFilters] = useState(initialFilterState);
    const [sorts, setSorts] = useState(initialSortState);

    const handleFilterChange = (tab: keyof typeof initialFilterState, newFilters: any) => {
        setFilters(prev => ({ ...prev, [tab]: newFilters }));
    };

    const handleSortChange = (tab: keyof typeof initialSortState, newSort: any) => {
        setSorts(prev => ({ ...prev, [tab]: newSort }));
    };

    useEffect(() => {
        // Reset filters when project changes
        setFilters(initialFilterState);
        setSorts(initialSortState);
    }, [project.id]);


    useEffect(() => {
        let subpage = null;
        if (isLedgerModalOpen) subpage = editingLedger ? 'Edit Ledger Entry' : 'Add New Ledger Entry';
        else if (isMaterialModalOpen) subpage = editingMaterial ? 'Edit Material Purchase' : 'Add New Material Purchase';
        else if (isPlantLogModalOpen) subpage = editingPlantLog ? 'Edit Equipment Log' : 'Add New Equipment Log';
        else if (isVehicleLogModalOpen) subpage = 'Add Vehicle Log';
        else if (isOtherExpenseModalOpen) subpage = editingOtherExpense ? 'Edit Expense' : 'Add New Expense';
        else if (isBillModalOpen) subpage = editingBill ? 'Edit Bill' : 'Add New Bill';
        else if (billForPayment) subpage = `Add Payment for Bill ${billForPayment.bill_number}`;
        else if (isCommissionModalOpen) subpage = editingCommission ? 'Edit Commission' : 'Add New Commission';
        else if (isUploadModalOpen) subpage = editingDocument ? 'Edit Document' : 'Upload Document';
        else if (previewingDocument) subpage = `Preview: ${previewingDocument.document_name}`;

        onSubpageChange(subpage);

        // Reset subpage when modals close
        return () => {
            onSubpageChange(null);
        };
    }, [
        isLedgerModalOpen, editingLedger,
        isMaterialModalOpen, editingMaterial,
        isPlantLogModalOpen, editingPlantLog,
        isVehicleLogModalOpen,
        isOtherExpenseModalOpen, editingOtherExpense,
        isBillModalOpen, editingBill, billForPayment,
        isCommissionModalOpen, editingCommission,
        isUploadModalOpen, editingDocument,
        previewingDocument,
        onSubpageChange
    ]);


    const handleOpenLedgerModal = (ledger: Ledger | null = null) => {
        setEditingLedger(ledger);
        setIsLedgerModalOpen(true);
    };
    
    const handleOpenMaterialModal = (material: MaterialPurchase | null = null) => {
        setEditingMaterial(material);
        setIsMaterialModalOpen(true);
    };

    const handleOpenPlantLogModal = (log: PlantLog | null = null) => {
        setEditingPlantLog(log);
        setIsPlantLogModalOpen(true);
    };

    const handleOpenOtherExpenseModal = (expense: OtherExpense | null = null) => {
        setEditingOtherExpense(expense);
        setIsOtherExpenseModalOpen(true);
    };

    const handleOpenBillModal = (bill: Bill | null = null) => {
        setEditingBill(bill);
        setIsBillModalOpen(true);
    };
    
    const handleOpenCommissionModal = (commission: Commission | null = null) => {
        setEditingCommission(commission);
        setIsCommissionModalOpen(true);
    };
    
    const handleOpenUploadModal = (doc: Attachment | null = null) => {
        setEditingDocument(doc);
        setIsUploadModalOpen(true);
    };

    const handleOpenPreviewModal = (doc: Attachment) => {
        setPreviewingDocument(doc);
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Overview': return <ProjectOverview project={project} appState={appState} setActiveTab={setActiveTab} />;
            case 'Ledger': return <ProjectLedger project={project} appState={appState} onAddLedger={() => handleOpenLedgerModal(null)} onEditLedger={handleOpenLedgerModal} filters={filters.ledger} sort={sorts.ledger} onFilterChange={(f) => handleFilterChange('ledger', f)} onSortChange={(s) => handleSortChange('ledger', s)} />;
            case 'Materials': return <ProjectMaterials project={project} appState={appState} onAddMaterial={() => handleOpenMaterialModal(null)} onEditMaterial={handleOpenMaterialModal} filters={filters.materials} sort={sorts.materials} onFilterChange={(f) => handleFilterChange('materials', f)} onSortChange={(s) => handleSortChange('materials', s)} />;
            case 'Plant / Equipment': return <ProjectPlantEquipment project={project} appState={appState} onAddLog={() => handleOpenPlantLogModal(null)} onEditLog={handleOpenPlantLogModal} filters={filters.plant} sort={sorts.plant} onFilterChange={(f) => handleFilterChange('plant', f)} onSortChange={(s) => handleSortChange('plant', s)} />;
            case 'Vehicles': return <ProjectVehicles project={project} appState={appState} onAddLog={() => setIsVehicleLogModalOpen(true)} filters={filters.vehicles} sort={sorts.vehicles} onFilterChange={(f) => handleFilterChange('vehicles', f)} onSortChange={(s) => handleSortChange('vehicles', s)} />;
            case 'Other Expenses': return <ProjectOtherExpenses project={project} appState={appState} onAddExpense={() => handleOpenOtherExpenseModal(null)} onEditExpense={handleOpenOtherExpenseModal} filters={filters.otherExpenses} sort={sorts.otherExpenses} onFilterChange={(f) => handleFilterChange('otherExpenses', f)} onSortChange={(s) => handleSortChange('otherExpenses', s)} />;
            case 'Bills': return <ProjectBills project={project} appState={appState} onAddBill={() => handleOpenBillModal(null)} onEditBill={handleOpenBillModal} onAddPayment={setBillForPayment} filters={filters.bills} sort={sorts.bills} onFilterChange={(f) => handleFilterChange('bills', f)} onSortChange={(s) => handleSortChange('bills', s)} />;
            case 'Commission': return <ProjectCommission project={project} appState={appState} onAddCommission={() => handleOpenCommissionModal(null)} onEditCommission={handleOpenCommissionModal} filters={filters.commission} sort={sorts.commission} onFilterChange={(f) => handleFilterChange('commission', f)} onSortChange={(s) => handleSortChange('commission', s)} />;
            case 'Reports': return <ProjectReports project={project} appState={appState} />;
            case 'Profit & Loss': return <ProjectPnl project={project} appState={appState} />;
            default: return <ProjectOverview project={project} appState={appState} setActiveTab={setActiveTab} />;
        }
    };

    return (
        <div className="space-y-6">
            <ProjectDetailHeader project={project} onBack={onBack} appState={appState} onAddLedger={() => handleOpenLedgerModal(null)} onAddMaterial={() => handleOpenMaterialModal(null)} />

            <ProjectSummaryBar project={project} appState={appState} />

            <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    {TABS.map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`relative whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                ${activeTab === tab
                                    ? (tab === 'Overview' ? 'border-indigo-600 text-indigo-600' : 'border-gov-orange text-gov-orange')
                                    : 'border-transparent text-gov-grey dark:text-gray-400 hover:text-gov-black dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-500'
                                }`}
                        >
                            {activeTab === tab && (
                                <motion.div
                                    layoutId="project-tab-indicator"
                                    className={`absolute bottom-[-1px] left-0 right-0 h-0.5 ${tab === 'Overview' ? 'bg-indigo-600' : 'bg-gov-orange'}`}
                                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                                />
                            )}
                            {tab}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="mt-6">
                {renderTabContent()}
            </div>

            {isLedgerModalOpen && (
                <LedgerModal
                    isOpen={isLedgerModalOpen}
                    onClose={() => setIsLedgerModalOpen(false)}
                    appState={appState}
                    project={project}
                    ledgerToEdit={editingLedger}
                    setActivePage={setActivePage}
                />
            )}
            
            {isMaterialModalOpen && (
                <MaterialModal
                    isOpen={isMaterialModalOpen}
                    onClose={() => setIsMaterialModalOpen(false)}
                    appState={appState}
                    project={project}
                    purchaseToEdit={editingMaterial}
                />
            )}

            {isPlantLogModalOpen && (
                <PlantLogModal
                    isOpen={isPlantLogModalOpen}
                    onClose={() => setIsPlantLogModalOpen(false)}
                    appState={appState}
                    project={project}
                    logToEdit={editingPlantLog}
                />
            )}

            {isVehicleLogModalOpen && (
                <VehicleLogModal
                    isOpen={isVehicleLogModalOpen}
                    onClose={() => setIsVehicleLogModalOpen(false)}
                    appState={appState}
                    project={project}
                />
            )}

            {isOtherExpenseModalOpen && (
                <OtherExpenseModal
                    isOpen={isOtherExpenseModalOpen}
                    onClose={() => setIsOtherExpenseModalOpen(false)}
                    appState={appState}
                    project={project}
                    expenseToEdit={editingOtherExpense}
                />
            )}

            {isBillModalOpen && (
                <BillModal
                    isOpen={isBillModalOpen}
                    onClose={() => setIsBillModalOpen(false)}
                    appState={appState}
                    project={project}
                    billToEdit={editingBill}
                />
            )}

            {billForPayment && (
                <BillPaymentModal
                    isOpen={!!billForPayment}
                    onClose={() => setBillForPayment(null)}
                    appState={appState}
                    bill={billForPayment}
                />
            )}
            
            {isCommissionModalOpen && (
                <CommissionModal
                    isOpen={isCommissionModalOpen}
                    onClose={() => setIsCommissionModalOpen(false)}
                    appState={appState}
                    project={project}
                    commissionToEdit={editingCommission}
                />
            )}

            {isUploadModalOpen && (
                <DocumentUploadModal
                    isOpen={isUploadModalOpen}
                    onClose={() => setIsUploadModalOpen(false)}
                    appState={appState}
                    project={project}
                    documentToEdit={editingDocument}
                />
            )}

            {previewingDocument && (
                <DocumentPreviewModal
                    isOpen={!!previewingDocument}
                    onClose={() => setPreviewingDocument(null)}
                    doc={previewingDocument}
                    appState={appState}
                />
            )}
        </div>
    );
};
