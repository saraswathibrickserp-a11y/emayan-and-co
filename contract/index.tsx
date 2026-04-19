import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
// FIX: Changed import to use PascalCase 'Dashboard' to match standard component naming and resolve TS1149 casing conflict error.
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { Vendors } from './pages/Vendors';
import { Supervisors } from './pages/Supervisors';
import { ProjectDetail } from './pages/ProjectDetail';
import { GovPage, ProjectTab, GovAppStateHook } from './types';
import { useGovAppState } from './hooks/useGovAppState';
import { ToastContainer } from '../components/ToastContainer';
import { Breadcrumbs, BreadcrumbItem } from '../components/Breadcrumbs';
import { GlobalSearch } from './components/GlobalSearch';
import { GOV_NAV_ITEMS } from './constants';

export interface GovSiteAppProps {
    theme: 'light' | 'dark';
    toggleTheme: () => void;
    onBack?: () => void;
    externalAppState?: GovAppStateHook;
}

export const GovSiteApp: React.FC<GovSiteAppProps> = ({ theme, toggleTheme, onBack, externalAppState }) => {
    const [activePage, setActivePage] = useState<GovPage>('Dashboard');
    const [viewingProjectId, setViewingProjectId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<ProjectTab>('Overview');
    const [subPage, setSubPage] = useState<string | null>(null);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
    
    const internalAppState = useGovAppState();
    const appState = externalAppState || internalAppState;
    
    const viewingProject = useMemo(
        () => appState.state.projects.find(p => p.id === viewingProjectId),
        [appState.state.projects, viewingProjectId]
    );

    // Global Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
            
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setIsSearchOpen(true);
                return;
            }

            if (!isInput) {
                if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
                    e.preventDefault();
                    appState.redoLastAction();
                } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                    e.preventDefault();
                    appState.undoLastAction();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [appState]);

    const handleSetActivePage = (page: GovPage) => {
        setViewingProjectId(null);
        setActiveTab('Overview');
        setSubPage(null);
        setActivePage(page);
        setIsMobileNavOpen(false);
    };

    const handleViewProject = (projectId: string) => {
        setViewingProjectId(projectId);
        setActivePage('Projects');
        setIsMobileNavOpen(false);
    };

    const handleSearchNavigate = (page: GovPage, projectId?: string, tab?: ProjectTab) => {
        if (projectId) {
            setActivePage('Projects');
            setViewingProjectId(projectId);
            if (tab) setActiveTab(tab);
        } else {
            handleSetActivePage(page);
        }
    };

    const breadcrumbs = useMemo(() => {
        const items: BreadcrumbItem[] = [{ 
            label: 'Contract Works', 
            onClick: () => handleSetActivePage('Dashboard') 
        }];
    
        if (viewingProject) {
            items.push({ 
                label: 'Projects', 
                onClick: () => handleSetActivePage('Projects') 
            });
            items.push({ 
                label: viewingProject.name, 
                onClick: () => setActiveTab('Overview')
            });
            
            if (subPage) {
                 items.push({
                    label: activeTab,
                    onClick: () => setSubPage(null)
                });
                items.push({
                    label: subPage,
                    isCurrent: true
                });
            } else if (activeTab !== 'Overview') {
                items.push({
                    label: activeTab,
                    isCurrent: true
                });
            } else {
                 items[items.length -1].isCurrent = true;
            }
        } else {
            if (activePage !== 'Dashboard') {
                items.push({
                    label: activePage,
                    isCurrent: true
                });
            } else {
                items[0].isCurrent = true;
            }
        }
        return items;
    }, [activePage, viewingProject, activeTab, subPage]);

    const renderPage = () => {
        if (viewingProject) {
            return <ProjectDetail 
                        project={viewingProject} 
                        onBack={() => setViewingProjectId(null)} 
                        appState={appState} 
                        setActivePage={handleSetActivePage} 
                        activeTab={activeTab} 
                        setActiveTab={setActiveTab} 
                        onSubpageChange={setSubPage}
                    />;
        }

        switch (activePage) {
            case 'Dashboard':
                return <Dashboard appState={appState} onViewProject={handleViewProject} />;
            case 'Projects':
                return <Projects appState={appState} onViewProject={handleViewProject} />;
            case 'Vendors':
                return <Vendors appState={appState} />;
            case 'Supervisors':
                return <Supervisors appState={appState} />;
            default:
                return <Projects appState={appState} onViewProject={handleViewProject} />;
        }
    };

    const pageTitle = viewingProject ? viewingProject.name : activePage;

    return (
        <div className="flex h-screen bg-gov-surface dark:bg-gov-black text-gov-black dark:text-white overflow-hidden font-sans">
            <Sidebar 
                activePage={activePage} 
                setActivePage={handleSetActivePage} 
            />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header 
                    pageTitle={pageTitle as GovPage}
                    theme={theme}
                    toggleTheme={toggleTheme}
                    onOpenSearch={() => setIsSearchOpen(true)}
                    onOpenMenu={() => setIsMobileNavOpen(true)}
                    onBack={onBack}
                />
                <Breadcrumbs items={breadcrumbs} site="gov_site" />
                <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8">
                    {renderPage()}
                </main>
            </div>
            
            {/* Mobile Navigation Drawer */}
            <AnimatePresence>
                {isMobileNavOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsMobileNavOpen(false)}
                            className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm md:hidden"
                        />
                        <motion.div
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 left-0 w-[80%] max-w-xs bg-gov-black z-[70] md:hidden flex flex-col shadow-2xl rounded-r-2xl"
                        >
                            <div className="flex items-center justify-center h-24 flex-shrink-0 px-4 border-b border-white/5">
                                <div className="text-2xl font-display font-bold text-center tracking-wide">
                                    <span className="text-white">Contract</span>
                                    <span className="text-gov-orange">Works</span>
                                </div>
                            </div>
                            <nav className="flex-1 px-4 py-6 overflow-y-auto">
                                <ul className="space-y-2">
                                    {GOV_NAV_ITEMS.map(({ name, icon: Icon }) => (
                                        <li key={name}>
                                            <button
                                                onClick={() => handleSetActivePage(name)}
                                                className={`w-full flex items-center px-4 py-4 text-sm font-semibold rounded-xl transition-all ${
                                                    activePage === name
                                                        ? 'bg-gov-orange text-white shadow-lg shadow-gov-orange/20'
                                                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                                }`}
                                            >
                                                <Icon className="w-5 h-5 mr-4" />
                                                <span>{name}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                            <div className="p-6 border-t border-white/5">
                                <div className="text-xs text-center text-gray-500">
                                    Contract Works v1.0
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <GlobalSearch 
                isOpen={isSearchOpen} 
                onClose={() => setIsSearchOpen(false)} 
                appState={appState} 
                onNavigate={handleSearchNavigate} 
            />

            <ToastContainer />
        </div>
    );
};
