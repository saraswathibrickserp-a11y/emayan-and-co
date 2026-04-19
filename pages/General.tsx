/**
 * GENERAL (ALL) TAB - MASTER PAGE
 * 
 * Central hub for:
 * 1. Dashboard - Aggregated overview across all businesses
 * 2. Global vendors management (EDITABLE)
 * 3. Aggregated worker views (READ-ONLY)
 * 4. Vehicles & Machinery (READ-ONLY)
 * 5. Transport & Logistics (READ-ONLY)
 * 6. Expense Categories (READ-ONLY)
 * 7. Aggregated expense views (READ-ONLY)
 * 8. Vendor payment summaries (READ-ONLY)
 * 9. Aggregated material lists (READ-ONLY)
 * 10. Documents (READ-ONLY)
 * 
 * CRITICAL RULES:
 * - Only Vendors are editable (WRITE operations)
 * - All other sections are read-only (READ-ONLY)
 * - No data duplication
 * - Business metadata is preserved
 * - Aggregate, not recalculate (Total Profit = FlyAsh + Paver + Contract)
 */

import React, { useState, useMemo, useEffect } from 'react';
import { AppStateHook } from '../types';
import { PaverAppStateHook } from '../types-paver';
import { GovAppStateHook } from '../contract/types';
import { useGlobalVendors } from '../hooks/useGlobalVendors';
import { 
    aggregateWorkers,
    aggregateVehicles,
    aggregateExpenses,
    aggregateEquipment,
    aggregateAttachments,
    aggregateTransportLogs,
    computeVendorPaymentSummary,
    computeBusinessSummaries,
    aggregateMaterials
} from '../utils/aggregationUtils';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../components/Card';
import { useTheme } from '../hooks/useTheme';
import { GeneralVendors } from '../components/GeneralVendors';
import { GeneralWorkers } from '../components/GeneralWorkers';
import { GeneralExpenses } from '../components/GeneralExpenses';
import { GeneralPaymentsSummary } from '../components/GeneralPaymentsSummary';
import { GeneralDashboard } from '../components/GeneralDashboard';
import { GeneralVehiclesEquipment } from '../components/GeneralVehiclesEquipment';
import { GeneralDocuments } from '../components/GeneralDocuments';
import { GeneralTransport } from '../components/GeneralTransport';
import { GeneralExpenseCategories } from '../components/GeneralExpenseCategories';
import { EXPENSE_CATEGORIES } from '../constants';
import { PAVER_EXPENSE_CATEGORIES } from '../constants-paver';

interface GeneralProps {
    flyashAppState: AppStateHook;
    paverAppState: PaverAppStateHook;
    contractAppState?: GovAppStateHook;
}

type GeneralTab = 'dashboard' | 'vendors' | 'workers' | 'vehicles' | 'transport' | 'categories' | 'materials' | 'expenses' | 'payments' | 'documents';

export const General: React.FC<GeneralProps> = ({ 
    flyashAppState, 
    paverAppState, 
    contractAppState 
}) => {
    const [theme] = useTheme();
    const globalVendors = useGlobalVendors();
    const [activeTab, setActiveTab] = useState<GeneralTab>('dashboard');
    const [syncKey, setSyncKey] = useState(0);

    const flyashState = flyashAppState.state;
    const paverState = paverAppState.state;
    const contractState = contractAppState?.state;

    /**
     * REAL-TIME SYNC MECHANISM
     * Watches for changes in business data and triggers re-aggregation
     */
    useEffect(() => {
        setSyncKey(prev => prev + 1);
    }, [
        flyashState?.workers, flyashState?.expenses, flyashState?.purchases,
        flyashState?.vendorPayments, flyashState?.materials, flyashState?.vehicles,
        flyashState?.sales, flyashState?.customExpenseCategories,
        paverState?.workers, paverState?.expenses, paverState?.purchases,
        paverState?.vendorPayments, paverState?.materials, paverState?.vehicles,
        paverState?.sales, paverState?.customExpenseCategories,
        contractState?.people, contractState?.other_expenses, contractState?.vendors,
        contractState?.vehicle_master, contractState?.vehicle_logs,
        contractState?.plant, contractState?.plant_logs, contractState?.plant_expenses,
        contractState?.attachments, contractState?.bills, contractState?.ledger_expenses,
        contractState?.commissions, contractState?.material_purchases,
        contractState?.ledger_expense_categories, contractState?.other_expense_categories,
        globalVendors.vendors
    ]);

    // ===== AGGREGATED DATA =====

    // Dashboard summaries
    const businessSummaries = useMemo(() => 
        computeBusinessSummaries(flyashState, paverState, contractState),
    [flyashState, paverState, contractState]);

    // Workers
    const aggregatedWorkers = useMemo(() => 
        aggregateWorkers(flyashState?.workers, paverState?.workers, contractState?.people || []),
    [flyashState?.workers, paverState?.workers, contractState?.people]);

    // Expenses
    const aggregatedExpenses = useMemo(() => 
        aggregateExpenses(flyashState?.expenses, paverState?.expenses, contractState?.other_expenses || []),
    [flyashState?.expenses, paverState?.expenses, contractState?.other_expenses]);

    // Vendor Payments
    const vendorPaymentSummaries = useMemo(() => 
        computeVendorPaymentSummary(
            globalVendors.vendors,
            flyashState?.vendorPayments,
            paverState?.vendorPayments,
            flyashState?.purchases,
            paverState?.purchases,
            [],
            []
        ),
    [globalVendors.vendors, flyashState?.vendorPayments, paverState?.vendorPayments, flyashState?.purchases, paverState?.purchases]);

    // Materials
    const aggregatedMaterials = useMemo(() => 
        aggregateMaterials(flyashState?.materials, paverState?.materials),
    [flyashState?.materials, paverState?.materials]);

    // Vehicles (flyash + paver vehicles + contract vehicle_master)
    const aggregatedVehicles = useMemo(() => 
        aggregateVehicles(flyashState?.vehicles, paverState?.vehicles, contractState?.vehicle_master || []),
    [flyashState?.vehicles, paverState?.vehicles, contractState?.vehicle_master]);

    // Equipment / Plant & Machinery (contract only per DDL)
    const aggregatedEquipment = useMemo(() => 
        aggregateEquipment(contractState?.plant || []),
    [contractState?.plant]);

    // Documents / Attachments (contract only per DDL)
    const aggregatedDocuments = useMemo(() => 
        aggregateAttachments(contractState?.attachments || []),
    [contractState?.attachments]);

    // Transport / Vehicle Logs (contract only per DDL)
    const aggregatedTransportLogs = useMemo(() => 
        aggregateTransportLogs(contractState?.vehicle_logs || []),
    [contractState?.vehicle_logs]);

    // Expense Categories
    const flyashCategories = useMemo(() => {
        const defaults = EXPENSE_CATEGORIES || [];
        const custom = flyashState?.customExpenseCategories || [];
        const deleted = flyashState?.deletedDefaultCategories || [];
        return [...defaults.filter((c: string) => !deleted.includes(c)), ...custom];
    }, [flyashState?.customExpenseCategories, flyashState?.deletedDefaultCategories]);

    const paverCategories = useMemo(() => {
        const defaults = PAVER_EXPENSE_CATEGORIES || [];
        const custom = paverState?.customExpenseCategories || [];
        const deleted = paverState?.deletedDefaultCategories || [];
        return [...defaults.filter((c: string) => !deleted.includes(c)), ...custom];
    }, [paverState?.customExpenseCategories, paverState?.deletedDefaultCategories]);

    const tabs: { id: GeneralTab; label: string; icon: string }[] = [
        { id: 'dashboard', label: 'Overview', icon: '📊' },
        { id: 'vendors', label: 'Vendors', icon: '🏢' },
        { id: 'workers', label: 'Workers', icon: '👷' },
        { id: 'vehicles', label: 'Vehicles & Machinery', icon: '🚗' },
        { id: 'transport', label: 'Transport', icon: '🚛' },
        { id: 'categories', label: 'Expense Categories', icon: '🏷️' },
        { id: 'expenses', label: 'Expenses', icon: '💳' },
        { id: 'payments', label: 'Payments', icon: '💰' },
        { id: 'materials', label: 'Materials', icon: '📦' },
        { id: 'documents', label: 'Documents', icon: '📄' }
    ];

    const renderTab = () => {
        switch (activeTab) {
            case 'dashboard':
                return <GeneralDashboard summaries={businessSummaries} />;
            case 'vendors':
                return (
                    <GeneralVendors 
                        globalVendors={globalVendors}
                        flyashAppState={flyashAppState}
                        paverAppState={paverAppState}
                        contractAppState={contractAppState}
                    />
                );
            case 'workers':
                return <GeneralWorkers workers={aggregatedWorkers} />;
            case 'vehicles':
                return <GeneralVehiclesEquipment vehicles={aggregatedVehicles} equipment={aggregatedEquipment} />;
            case 'transport':
                return <GeneralTransport transportLogs={aggregatedTransportLogs} />;
            case 'categories':
                return (
                    <GeneralExpenseCategories
                        flyashCategories={flyashCategories}
                        paverCategories={paverCategories}
                        contractLedgerCategories={contractState?.ledger_expense_categories || []}
                        contractOtherCategories={contractState?.other_expense_categories || []}
                    />
                );
            case 'expenses':
                return <GeneralExpenses expenses={aggregatedExpenses} />;
            case 'payments':
                return <GeneralPaymentsSummary paymentSummaries={vendorPaymentSummaries} />;
            case 'materials':
                return (
                    <div className="space-y-4">
                        {aggregatedMaterials.length === 0 ? (
                            <Card title="Materials">
                                <p className="text-text-secondary dark:text-dark-text-secondary text-center py-8">
                                    No materials configured across all businesses.
                                </p>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {aggregatedMaterials.map((mat) => (
                                    <Card key={mat.material} title={mat.material}>
                                        <div className="flex gap-2 flex-wrap">
                                            {mat.business.map(b => (
                                                <span
                                                    key={b}
                                                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                                                        b === 'flyash' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300' :
                                                        b === 'paver' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                                                        'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                                                    }`}
                                                >
                                                    {b.toUpperCase()}
                                                </span>
                                            ))}
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                );
            case 'documents':
                return <GeneralDocuments documents={aggregatedDocuments} />;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-4 md:space-y-6 relative">
            {/* Header */}
            <div className="flex flex-col gap-2">
                <h1 className="text-xl md:text-2xl font-display font-bold text-text-primary dark:text-dark-text-primary">
                    Master Control
                </h1>
                <p className="text-text-secondary dark:text-dark-text-secondary text-xs md:text-sm">
                    Unified management across Fly Ash ERP, Paver ERP & Contract ERP
                </p>
            </div>

            {/* Tab Navigation */}
            <div className="relative p-1 bg-gray-100/80 dark:bg-dark-content-area rounded-xl border border-border dark:border-dark-border flex w-full h-auto shadow-inner overflow-x-auto">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative px-3 md:px-4 py-2 text-[10px] md:text-xs font-bold uppercase tracking-widest rounded-lg transition-all duration-200 flex-shrink-0 whitespace-nowrap ${
                            activeTab === tab.id ? 'text-white' : 'text-text-muted dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary'
                        }`}
                    >
                        {activeTab === tab.id && (
                            <motion.div
                                layoutId="general-tab-pill"
                                className="absolute inset-0 bg-primary dark:bg-dark-primary rounded-lg shadow-md z-0"
                                transition={{ type: "spring", bounce: 0.1, duration: 0.3 }}
                            />
                        )}
                        <span className="relative z-10">{tab.icon} {tab.label}</span>
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="relative">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="w-full"
                    >
                        {renderTab()}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
};
