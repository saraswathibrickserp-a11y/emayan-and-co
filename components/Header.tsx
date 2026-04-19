
import React, { useState, useEffect } from 'react';
import { Page, AppStateHook } from './../types';
import { GlobalSearch } from './GlobalSearch';

interface HeaderProps {
    pageTitle: Page;
    theme: 'light' | 'dark';
    toggleTheme: () => void;
    appState: AppStateHook;
    setActivePage: (page: Page) => void;
    onOpenSearch: () => void;
    onOpenHelp: () => void;
    onToggleMobileSidebar: () => void;
}

const SearchIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
);

const KeyboardIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <rect x="2" y="4" width="20" height="16" rx="2" ry="2"/><line x1="6" y1="8" x2="6" y2="8"/><line x1="10" y1="8" x2="10" y2="8"/><line x1="14" y1="8" x2="14" y2="8"/><line x1="18" y1="8" x2="18" y2="8"/><line x1="6" y1="12" x2="6" y2="12"/><line x1="10" y1="12" x2="10" y2="12"/><line x1="14" y1="12" x2="14" y2="12"/><line x1="18" y1="12" x2="18" y2="12"/><line x1="7" y1="16" x2="17" y2="16"/>
    </svg>
);

const HamburgerIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
);

export const Header: React.FC<HeaderProps> = ({ pageTitle, theme, toggleTheme, appState, setActivePage, onOpenSearch, onOpenHelp, onToggleMobileSidebar }) => {
    const [isSearchOpenLocal, setIsSearchOpenLocal] = useState(false);

    // Sync with global trigger
    useEffect(() => {
        const handleSearch = () => setIsSearchOpenLocal(true);
        window.addEventListener('keydown', (e) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const cmd = isMac ? e.metaKey : e.ctrlKey;
            if (cmd && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setIsSearchOpenLocal(true);
            }
        });
    }, []);

    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const mod = isMac ? '⌘' : 'Ctrl';

    return (
        <>
            <header className="px-4 md:px-6 lg:px-8 py-4 sticky top-0 z-20">
                <div className="bg-white/90 dark:bg-dark-card/80 backdrop-blur-lg border border-border dark:border-dark-border rounded-2xl shadow-main flex justify-between items-center p-4">
                    {/* Hamburger menu for mobile */}
                    <button
                        onClick={onToggleMobileSidebar}
                        className="md:hidden p-2 rounded-lg text-text-secondary dark:text-dark-text-secondary hover:bg-gray-100 dark:hover:bg-gray-500/10 hover:text-primary transition-all focus:ring-2 focus:ring-primary/50 outline-none group h-10 w-10 flex items-center justify-center"
                        aria-label="Toggle menu"
                    >
                        <HamburgerIcon className="h-6 w-6" />
                    </button>

                    <h1 className="text-xl md:text-2xl font-display font-bold text-text-primary dark:text-dark-text-primary ml-4 md:ml-0">{pageTitle}</h1>
                    <div className="flex items-center space-x-2 md:space-x-4 flex-grow justify-end"> {/* Added flex-grow and justify-end to align elements to the right and control spacing */}
                         <button
                            onClick={() => setIsSearchOpenLocal(true)}
                            className="flex items-center flex-grow max-w-[calc(100%-100px)] md:max-w-xs lg:max-w-md text-sm text-text-secondary dark:text-dark-text-secondary bg-gray-50 dark:bg-dark-background dark:border-dark-border border border-border dark:md:border-dark-border rounded-lg px-3 h-10 hover:border-gray-300 dark:hover:border-gray-500 transition-all focus:ring-2 focus:ring-primary/50 outline-none group"
                         >
                            <SearchIcon className="h-5 w-5 group-hover:text-primary transition-colors" />
                            <span className="ml-2 hidden md:inline">Search...</span> {/* Hidden on mobile */}
                            <kbd className="ml-auto text-xs font-sans font-semibold text-text-muted dark:text-dark-text-secondary border border-border dark:border-dark-border rounded px-1.5 py-1 hidden md:inline">
                                {mod}K
                            </kbd>
                         </button>
                         
                         <button 
                            onClick={onOpenHelp} 
                            className="h-10 w-10 p-0 rounded-lg flex items-center justify-center text-text-secondary dark:text-dark-text-secondary hover:bg-gray-100 dark:hover:bg-gray-500/10 hover:text-primary transition-all focus:ring-2 focus:ring-primary/50 outline-none flex-shrink-0"
                            title="Keyboard Shortcuts (?)"
                        >
                            <KeyboardIcon />
                         </button>
                    </div>
                </div>
            </header>
            <GlobalSearch 
                isOpen={isSearchOpenLocal} 
                onClose={() => setIsSearchOpenLocal(false)} 
                appState={appState} 
                setActivePage={setActivePage}
            />
        </>
    );
};