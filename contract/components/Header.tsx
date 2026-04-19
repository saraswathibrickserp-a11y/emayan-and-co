import React from 'react';
import { GovPage } from '../types';
import { ThemeToggle } from '../../components/ThemeToggle';

interface HeaderProps {
    pageTitle: GovPage;
    theme: 'light' | 'dark';
    toggleTheme: () => void;
    onOpenSearch: () => void;
    onOpenMenu?: () => void; // Added for mobile navigation
    onBack?: () => void;
}

const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
);

const MenuIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
);

const BackIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 19l-7-7 7-7"/>
    </svg>
);

export const Header: React.FC<HeaderProps> = ({ pageTitle, theme, toggleTheme, onOpenSearch, onOpenMenu, onBack }) => {
    return (
        <header className="px-4 md:px-6 lg:px-8 py-4 sticky top-0 z-20">
            <div className="bg-white/80 dark:bg-dark-card backdrop-blur-lg border border-gray-200 dark:border-gray-800 rounded-2xl shadow-lg flex justify-between items-center p-3 sm:p-4">
                <div className="flex items-center gap-2">
                    {onBack && (
                        <button 
                            onClick={onBack}
                            className="p-2 -ml-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gov-black dark:text-white transition-colors"
                            aria-label="Go back to home"
                            title="Back to home"
                        >
                            <BackIcon />
                        </button>
                    )}
                    {onOpenMenu && (
                        <button 
                            onClick={onOpenMenu}
                            className="md:hidden p-2 -ml-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gov-black dark:text-white transition-colors"
                            aria-label="Open navigation menu"
                        >
                            <MenuIcon />
                        </button>
                    )}
                    <h1 className="text-lg md:text-2xl font-display font-bold text-gov-black dark:text-white truncate mr-4">{pageTitle}</h1>
                </div>
                
                <div className="flex items-center space-x-3">
                     <button 
                        onClick={onOpenSearch}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gov-grey dark:text-gray-400 transition-all group border border-transparent hover:border-gov-orange/30"
                        title="Global Search (Ctrl + K)"
                     >
                        <SearchIcon />
                        <span className="hidden sm:inline text-sm font-medium">Search...</span>
                        <kbd className="hidden md:inline-block ml-2 text-xs font-sans bg-white dark:bg-black/50 px-1.5 rounded border border-gray-300 dark:border-gray-600 group-hover:border-gov-orange/50 text-gray-500 dark:text-gray-500">Ctrl K</kbd>
                     </button>
                     
                     <div className="h-6 w-px bg-gray-300 dark:bg-gray-700 mx-1"></div>
                     <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
                </div>
            </div>
        </header>
    );
};