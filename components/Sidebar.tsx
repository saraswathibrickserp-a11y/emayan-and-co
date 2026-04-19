import React from 'react';
import { motion } from 'framer-motion';
import { NAV_ITEMS } from '../constants';
import { PAVER_NAV_ITEMS } from '../constants-paver';
import { Page } from '../types';
import { PaverPage } from '../types-paver';

interface SidebarProps {
    activePage: Page | PaverPage;
    setActivePage: (page: Page | PaverPage) => void;
    activeBusiness: 'general' | 'flyash' | 'paver' | 'contract';
    setActiveBusiness: (business: 'general' | 'flyash' | 'paver' | 'contract') => void;
    isMobileSidebarOpen: boolean;
    setMobileSidebarOpen: (isOpen: boolean) => void;
}

const Logo: React.FC<{ business: 'general' | 'flyash' | 'paver' | 'contract'; onClick: () => void }> = ({ business, onClick }) => (
    <button onClick={onClick} className="flex items-center justify-center py-3 px-4 w-full focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-dark-primary rounded-lg">
        <div className="text-xl font-display font-bold text-center tracking-wider">
            <span className="text-text-primary dark:text-white">
                {business === 'general' ? 'General' : business === 'flyash' ? 'FlyAsh' : business === 'paver' ? 'Paver' : 'Contract'}
            </span>
            <span className="text-primary dark:text-dark-primary">{business === 'general' ? '' : ' ERP'}</span>
        </div>
    </button>
);

const BusinessTabs: React.FC<{ activeBusiness: 'general' | 'flyash' | 'paver' | 'contract'; setActiveBusiness: (business: 'general' | 'flyash' | 'paver' | 'contract') => void }> = ({ activeBusiness, setActiveBusiness }) => (
    <div className="px-4 py-2 flex gap-2 border-b border-border dark:border-white/10 flex-wrap">
        <button
            onClick={() => setActiveBusiness('general')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeBusiness === 'general'
                    ? 'bg-primary dark:bg-dark-primary text-white'
                    : 'bg-transparent hover:bg-gray-200 dark:hover:bg-white/5 text-text-secondary dark:text-dark-text-inactive'
            }`}
        >
            General
        </button>
        <button
            onClick={() => setActiveBusiness('flyash')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeBusiness === 'flyash'
                    ? 'bg-primary dark:bg-dark-primary text-white'
                    : 'bg-transparent hover:bg-gray-200 dark:hover:bg-white/5 text-text-secondary dark:text-dark-text-inactive'
            }`}
        >
            Fly Ash
        </button>
        <button
            onClick={() => setActiveBusiness('paver')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeBusiness === 'paver'
                    ? 'bg-primary dark:bg-dark-primary text-white'
                    : 'bg-transparent hover:bg-gray-200 dark:hover:bg-white/5 text-text-secondary dark:text-dark-text-inactive'
            }`}
        >
            Paver
        </button>
        <button
            onClick={() => setActiveBusiness('contract')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeBusiness === 'contract'
                    ? 'bg-primary dark:bg-dark-primary text-white'
                    : 'bg-transparent hover:bg-gray-200 dark:hover:bg-white/5 text-text-secondary dark:text-dark-text-inactive'
            }`}
        >
            Contract
        </button>
    </div>
);

export const Sidebar: React.FC<SidebarProps> = ({ 
    activePage, 
    setActivePage, 
    activeBusiness,
    setActiveBusiness,
    isMobileSidebarOpen, 
    setMobileSidebarOpen 
}) => {
    // Hide sidebar when Contract ERP is active (it has its own UI)
    if (activeBusiness === 'contract') {
        return null;
    }

    // General mode shows only General (All) page + Dashboard, Settings
    const generalNavItems = [
        { name: 'General (All)', icon: (props: any) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('circle', { cx: "12", cy: "12", r: "9" }), React.createElement('path', { d: "M2 12h20" }), React.createElement('path', { d: "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" })) },
        { name: 'Settings', icon: (props: any) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" }), React.createElement('circle', { cx: "12", cy: "12", r: "3" })) },
    ];
    
    const navItems = activeBusiness === 'general' ? generalNavItems : (activeBusiness === 'flyash' ? NAV_ITEMS : PAVER_NAV_ITEMS);

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex w-64 bg-sidebar dark:bg-dark-sidebar text-text-secondary dark:text-dark-text-inactive flex-shrink-0 flex-col rounded-r-2xl shadow-2xl border-r border-border dark:border-none">
                <Logo business={activeBusiness} onClick={() => setActivePage('Dashboard')} />
                <BusinessTabs activeBusiness={activeBusiness} setActiveBusiness={setActiveBusiness} />
                <nav className="flex-1 px-4">
                    <ul className="space-y-2">
                        {navItems.map(({ name, icon: Icon }) => (
                            <li key={name} className="relative">
                                <a
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setActivePage(name as Page | PaverPage);
                                    }}
                                    className={`flex items-center px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-200 group relative ${
                                        activePage === name
                                            ? 'text-primary dark:text-white'
                                            : 'hover:bg-table-row-hover dark:hover:bg-white/5 text-text-secondary dark:text-dark-text-inactive hover:text-text-primary dark:hover:text-white'
                                    }`}
                                >
                                    {activePage === name && (
                                        <motion.div
                                            layoutId="nav-pill"
                                            className="absolute inset-0 bg-sidebar-active-bg dark:bg-dark-primary/20 rounded-lg shadow-sm dark:shadow-lg"
                                            transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                                        />
                                    )}
                                    {activePage === name && (
                                        <motion.span
                                            layoutId="nav-indicator"
                                            className="absolute left-0 top-0 h-full w-1 bg-primary dark:bg-dark-primary shadow-[0_0_15px] shadow-primary dark:shadow-glow-primary-dark rounded-r-full"
                                            transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                                        />
                                    )}
                                    <Icon className="w-5 h-5 mr-4 relative z-10" />
                                    <span className="relative z-10">{name}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="p-4 text-center text-xs text-text-muted dark:text-dark-text-inactive/50">
                    <p>&copy; {new Date().getFullYear()} {activeBusiness === 'flyash' ? 'FlyAsh' : 'Paver'} ERP</p>
                </div>
            </aside>

            {/* Mobile Sidebar Drawer */}
            <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: isMobileSidebarOpen ? '0%' : '-100%' }}
                transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                className="fixed inset-y-0 left-0 z-50 w-64 bg-sidebar dark:bg-dark-sidebar text-text-secondary dark:text-dark-text-inactive flex flex-col shadow-2xl md:hidden"
            >
                <div className="flex justify-between items-center py-3 px-4 border-b border-border dark:border-white/10">
                    <Logo business={activeBusiness} onClick={() => { setActivePage('Dashboard'); setMobileSidebarOpen(false); }} />
                </div>
                <BusinessTabs activeBusiness={activeBusiness} setActiveBusiness={setActiveBusiness} />
                <nav className="flex-1 px-4 py-4 overflow-y-auto">
                    <ul className="space-y-2">
                        {navItems.map(({ name, icon: Icon }) => (
                            <li key={name} className="relative">
                                <a
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setActivePage(name as Page | PaverPage);
                                        setMobileSidebarOpen(false);
                                    }}
                                    className={`flex items-center px-4 py-3 text-base font-semibold rounded-lg transition-all duration-200 group relative ${
                                        activePage === name
                                            ? 'text-primary dark:text-white'
                                            : 'hover:bg-table-row-hover dark:hover:bg-white/5 text-text-secondary dark:text-dark-text-inactive hover:text-text-primary dark:hover:text-white'
                                    }`}
                                >
                                    {activePage === name && (
                                        <motion.div
                                            layoutId="mobile-nav-pill"
                                            className="absolute inset-0 bg-sidebar-active-bg dark:bg-dark-primary/20 rounded-lg shadow-sm dark:shadow-lg"
                                        />
                                    )}
                                    {activePage === name && (
                                        <motion.span
                                            layoutId="mobile-nav-indicator"
                                            className="absolute left-0 top-0 h-full w-1 bg-primary dark:bg-dark-primary shadow-[0_0_15px] shadow-primary dark:shadow-glow-primary-dark rounded-r-full"
                                        />
                                    )}
                                    <Icon className="w-6 h-6 mr-4 relative z-10" />
                                    <span className="relative z-10">{name}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="p-4 text-center text-xs text-text-muted dark:text-dark-text-inactive/50 border-t border-border dark:border-white/10">
                    <p>&copy; {new Date().getFullYear()} {activeBusiness === 'flyash' ? 'FlyAsh' : 'Paver'} ERP</p>
                </div>
            </motion.aside>
        </>
    );
};