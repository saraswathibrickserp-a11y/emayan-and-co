import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Settings } from './pages/Settings';
import { Purchases } from './pages/Purchases';
import { Production } from './pages/Production';
import { Sales } from './pages/Sales';
import { Expenses } from './pages/Expenses';
import { Vendors } from './pages/Vendors';
import { Workers } from './pages/Workers';
import { Attendance } from './pages/Attendance';
import { Reports } from './pages/Reports';
import { General } from './pages/General';
import { useAppState } from './hooks/useAppState';
import { usePaverAppState } from './hooks/usePaverAppState';
import { Page, AppStateHook } from './types';
import { PaverPage } from './types-paver';
import { ContractAppWrapper } from './components/ContractAppWrapper';
import { calculateMaterialLedgers, processTransactions, calculateFullCostMetrics } from './utils/calculations';
import { ToastContainer } from './components/ToastContainer';
import { useTheme } from './hooks/useTheme';
import { Breadcrumbs, BreadcrumbItem } from './components/Breadcrumbs';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { ShortcutHelpModal } from './components/ShortcutHelpModal';
import { QuickAddFAB } from './components/QuickAddFAB';
import { motion, AnimatePresence } from 'framer-motion';
import { Spinner } from './components/Spinner';
import { StorageDebugger } from './utils/storageDebugger';
import { useGovAppState } from './contract/hooks/useGovAppState';

// Global Modals for Quick Add
import { PurchaseModal } from './components/PurchaseModal';
import { ProductionModal } from './components/ProductionModal';
import { SalesModal } from './components/SalesModal';
import { ExpenseModal } from './components/ExpenseModal';
import { WorkerMasterModal } from './components/WorkerMasterModal';
import { SingleAttendanceModal } from './components/SingleAttendanceModal';
import { VendorModal } from './components/VendorModal';
import { getTodayDateString } from './utils/formatters';

// Make StorageDebugger available globally for console debugging
(window as any).StorageDebugger = StorageDebugger;
console.log('✅ StorageDebugger available - run StorageDebugger.getAllData() in console to check data');


const App: React.FC = () => {
    const [activeBusiness, setActiveBusiness] = useState<'general' | 'flyash' | 'paver' | 'contract'>('flyash');
    const [activePage, setActivePage] = useState<Page | PaverPage>('Dashboard');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);

    // Modal Control States
    const [showPurchaseModal, setShowPurchaseModal] = useState(false);
    const [showProductionModal, setShowProductionModal] = useState(false);
    const [showSalesModal, setShowSalesModal] = useState(false);
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [showWorkerModal, setShowWorkerModal] = useState(false);
    const [showAttendanceModal, setShowAttendanceModal] = useState(false);
    const [showVendorModal, setShowVendorModal] = useState(false);

    // Multi-Business State Management
    const flyashAppState = useAppState();
    const paverAppState = usePaverAppState();
    const contractAppState = useGovAppState();
    // For 'general' and 'contract' modes, default to flyashAppState (won't be used anyway)
    // For 'flyash' mode, use flyashAppState; for 'paver' mode, use paverAppState
    const appState = (activeBusiness === 'paver' ? paverAppState : flyashAppState) as AppStateHook;
    const { state } = appState || { state: null };
    const [theme, toggleTheme] = useTheme();

    useEffect(() => {
        // Deterministic delay for first render to allow state hooks to stabilize
        const timer = setTimeout(() => setIsInitialized(true), 0);
        return () => clearTimeout(timer);
    }, []);

    // Context-aware Add New callback
    const handleContextualAdd = () => {
        const addBtn = document.querySelector('[data-shortcut="add-new"]') as HTMLElement;
        if (addBtn) {
            addBtn.click();
        } else {
            // If no local button, trigger the global FAB menu instead
            setIsQuickAddOpen(true);
        }
    };

    const handleContextualSave = () => {
        const saveBtn = document.querySelector('button[type="submit"], [data-shortcut="save"]') as HTMLElement;
        if (saveBtn) saveBtn.click();
    };

    useKeyboardShortcuts({
        activePage: activePage,
        onNavigate: (page) => {
            setActivePage(page);
            setMobileSidebarOpen(false); 
        },
        onSearch: () => setIsSearchOpen(true),
        onAddNew: handleContextualAdd,
        onQuickAdd: () => setIsQuickAddOpen(prev => !prev),
        onSave: handleContextualSave,
        onUndo: () => appState.canUndo && appState.undoLastAction(),
        onRedo: () => appState.canRedo && appState.redoLastAction(),
        onToggleHelp: () => setIsHelpOpen(prev => !prev),
    });

    const materialLedgers = useMemo(() => {
        if (!state) return {};
        return calculateMaterialLedgers(state.openingStock, state.purchases, state.productionRuns, state.materials);
    }, [state]);

    const { finalFinishedGoods } = useMemo(() => {
        if (!state) return { finalFinishedGoods: { produced: 0, sold: 0, damaged: 0, balance: 0, avgCostPerBrick: 0, stockValue: 0 } as any };
        return processTransactions(state);
    }, [state]);

    const fullCostMetrics = useMemo(() => {
        if (!state) return { avgFullCostPerBrick: 0 };
        return calculateFullCostMetrics(state);
    }, [state]);

    
    const breadcrumbItems = useMemo(() => {
        const items: BreadcrumbItem[] = [{
            label: 'Home',
            onClick: () => setActivePage('Dashboard')
        }];
        
        if (activePage !== 'Dashboard') {
            items.push({
                label: activePage,
                isCurrent: true
            });
        } else {
            items[0].isCurrent = true;
        }
        return items;
    }, [activePage]);
    
    const renderRealTechPage = () => {
        // General (All) Tab Mode
        if (activeBusiness === 'general') {
            return <General flyashAppState={flyashAppState} paverAppState={paverAppState} contractAppState={contractAppState} />;
        }

        // Contract ERP - Full replacement of UI
        if (activeBusiness === 'contract') {
            return (
                <Suspense fallback={<div className="flex items-center justify-center h-full"><Spinner /></div>}>
                    <ContractAppWrapper theme={theme} toggleTheme={toggleTheme} onBack={() => setActiveBusiness('flyash')} appState={contractAppState} />
                </Suspense>
            );
        }

        // Fly Ash & Paver ERPs - Standard pages
        // Only FlyAsh/Paver modes need state check
        if (!state) {
            return (
                <div className="flex items-center justify-center h-full">
                    <Spinner />
                </div>
            );
        }

        switch (activePage) {
            case 'General (All)':
                return <General flyashAppState={flyashAppState} paverAppState={paverAppState} contractAppState={contractAppState} />;
            case 'Settings':
                return <Settings appState={appState} />;
            case 'Inventory (Purchases)':
                return <Purchases appState={appState} materialLedgers={materialLedgers} />;
            case 'Production':
                return <Production appState={appState} materialLedgers={materialLedgers} finishedGoods={finalFinishedGoods} />;
            case 'Sales':
                return <Sales appState={appState} finishedGoods={finalFinishedGoods} />;
            case 'Expenses':
                return <Expenses appState={appState} />;
            case 'Vendors':
                return <Vendors appState={appState} />;
            case 'Workers':
                return <Workers appState={appState} />;
            case 'Attendance':
                return <Attendance appState={appState} />;
            case 'Dashboard':
                return <Reports appState={appState} finishedGoods={finalFinishedGoods} fullCostMetrics={fullCostMetrics} />;
            default:
                return <Reports appState={appState} finishedGoods={finalFinishedGoods} fullCostMetrics={fullCostMetrics} />;
        }
    };

    if (!isInitialized) return null;

    // Contract ERP - Full Screen Mode
    if (activeBusiness === 'contract') {
        return (
            <div className="w-screen h-screen overflow-hidden bg-gov-surface dark:bg-gov-black">
                <Suspense fallback={<Spinner />}>
                    <ContractAppWrapper theme={theme} toggleTheme={toggleTheme} onBack={() => setActiveBusiness('flyash')} appState={contractAppState} />
                </Suspense>
                <ToastContainer />
            </div>
        );
    }

    // Fly Ash & Paver ERPs - Standard Layout
    return (
        <div className="flex h-screen bg-background dark:bg-dark-background text-text-primary dark:text-dark-text-primary overflow-hidden">
            <AnimatePresence>
                {isMobileSidebarOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                        onClick={() => setMobileSidebarOpen(false)}
                    />
                )}
            </AnimatePresence>

            <Sidebar 
                activePage={activePage} 
                setActivePage={setActivePage}
                activeBusiness={activeBusiness}
                setActiveBusiness={setActiveBusiness}
                isMobileSidebarOpen={isMobileSidebarOpen}
                setMobileSidebarOpen={setMobileSidebarOpen}
            />
            <div className={`flex-1 flex flex-col overflow-hidden ${isMobileSidebarOpen ? 'max-h-screen overflow-hidden md:max-h-full' : ''}`}>
                <Header 
                    pageTitle={activePage}
                    theme={theme}
                    toggleTheme={toggleTheme}
                    appState={appState}
                    setActivePage={setActivePage}
                    onOpenSearch={() => setIsSearchOpen(true)}
                    onOpenHelp={() => setIsHelpOpen(true)}
                    onToggleMobileSidebar={() => setMobileSidebarOpen(prev => !prev)}
                />
                <Breadcrumbs items={breadcrumbItems} site="real_tech" />
                <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8 bg-content-area dark:bg-dark-content-area">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activePage}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.12, ease: "easeOut" }}
                        >
                            {renderRealTechPage()}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>

            {/* Global Quick Add System */}
            <QuickAddFAB 
                activePage={activePage}
                onAddPurchase={() => setShowPurchaseModal(true)}
                onAddProduction={() => setShowProductionModal(true)}
                onAddSale={() => setShowSalesModal(true)}
                onAddExpense={() => setShowExpenseModal(true)}
                onAddWorker={() => setShowWorkerModal(true)}
                onAddAttendance={() => setShowAttendanceModal(true)}
                onAddVendor={() => setShowVendorModal(true)}
            />

            {/* Global Modal Container */}
            <AnimatePresence>
                {showPurchaseModal && (
                    <PurchaseModal 
                        isOpen={showPurchaseModal} 
                        onClose={() => setShowPurchaseModal(false)} 
                        appState={appState} 
                        materialLedgers={materialLedgers} 
                    />
                )}
                {showProductionModal && (
                    <ProductionModal 
                        isOpen={showProductionModal} 
                        onClose={() => setShowProductionModal(false)} 
                        appState={appState} 
                        materialLedgers={materialLedgers} 
                    />
                )}
                {showSalesModal && (
                    <SalesModal 
                        isOpen={showSalesModal} 
                        onClose={() => setShowSalesModal(false)} 
                        appState={appState} 
                        finishedGoodsStock={finalFinishedGoods.balance} 
                    />
                )}
                {showExpenseModal && (
                    <ExpenseModal 
                        isOpen={showExpenseModal} 
                        onClose={() => setShowExpenseModal(false)} 
                        appState={appState} 
                        date={getTodayDateString()}
                        showDateField={true}
                    />
                )}
                {showWorkerModal && (
                    <WorkerMasterModal 
                        isOpen={showWorkerModal} 
                        onClose={() => setShowWorkerModal(false)} 
                        appState={appState} 
                    />
                )}
                {showAttendanceModal && (
                    <SingleAttendanceModal 
                        isOpen={showAttendanceModal} 
                        onClose={() => setShowAttendanceModal(false)} 
                        appState={appState} 
                    />
                )}
                {showVendorModal && (
                    <VendorModal 
                        isOpen={showVendorModal} 
                        onClose={() => setShowVendorModal(false)} 
                        appState={appState} 
                    />
                )}
            </AnimatePresence>

            <ToastContainer />
            <ShortcutHelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
        </div>
    );
};

export default App;