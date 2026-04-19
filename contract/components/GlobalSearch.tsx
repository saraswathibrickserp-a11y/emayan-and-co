
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GovAppStateHook, GovPage, SearchResultGroup, ProjectTab } from '../types';
import { useDebounce } from '../hooks/useDebounce';
import { performSearch } from '../utils/search';
import { formatDate } from '../utils/formatters';

interface GlobalSearchProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    onNavigate: (page: GovPage, projectId?: string, tab?: ProjectTab) => void;
}

const RECENT_SEARCHES_KEY = 'contractWorksRecentSearches';

// Icons mapping
const Icons: Record<string, React.ReactNode> = {
    'Projects': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4 8 4v14"/><path d="M9 10a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v11H9z"/></svg>,
    'Ledgers': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="6" y="2" rx="2"/><path d="M16 2v20"/></svg>,
    'Materials': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
    'Plants': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 12h20M7 7l10 10M17 7l-10 10"/></svg>,
    'Vehicles': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v12c0 .6.4 1 1 1h8"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="16.5" cy="18.5" r="2.5"/></svg>,
    'Expenses': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
    'Bills': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
    'Commissions': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a7 7 0 1 0 0-14 7 7 0 0 0 0 14z"/><path d="M12 8a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/><path d="M9 12h6"/><path d="M12 9v6"/></svg>,
    'Vendors': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    'Supervisors': <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
};

const Highlight: React.FC<{ text: string; highlight: string }> = ({ text, highlight }) => {
    if (!highlight.trim()) {
        return <span>{text}</span>;
    }
    const regex = new RegExp(`(${highlight})`, 'gi');
    const parts = text.split(regex);
    return (
        <span>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <span key={i} className="font-bold text-gov-orange bg-gov-orange/10 rounded-sm px-0.5">
                        {part}
                    </span>
                ) : (
                    part
                )
            )}
        </span>
    );
};

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ isOpen, onClose, appState, onNavigate }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<SearchResultGroup[]>([]);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const debouncedSearchTerm = useDebounce(searchTerm, 200);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setSearchTerm('');
            inputRef.current?.focus();
            try {
                const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
                setRecentSearches(stored ? JSON.parse(stored) : []);
            } catch (e) {
                console.warn("Failed to load recent searches", e);
                setRecentSearches([]);
            }
        }
    }, [isOpen]);

    useEffect(() => {
        if (debouncedSearchTerm) {
            setResults(performSearch(debouncedSearchTerm, appState.state));
        } else {
            setResults([]);
        }
    }, [debouncedSearchTerm, appState.state]);
    
    const addToRecentSearches = (term: string) => {
        if (!term) return;
        const newRecent = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
        setRecentSearches(newRecent);
        try {
            localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(newRecent));
        } catch (e) {
            console.error("Failed to save recent searches", e);
        }
    };

    const handleResultClick = (item: any) => {
        addToRecentSearches(searchTerm);
        onNavigate(item.page, item.projectId, item.projectTab);
        onClose();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            onClose();
        }
        // Could add arrow key navigation logic here
    };
    
    const DefaultIcon = <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="fixed inset-0 bg-black/50 z-[100] flex justify-center pt-20 sm:pt-32 backdrop-blur-sm p-4"
                    onClick={onClose}
                    onKeyDown={handleKeyDown}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="relative w-full max-w-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[70vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Input */}
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-4 bg-white dark:bg-gray-900 z-10">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gov-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Search projects, expenses, vendors..."
                                className="w-full bg-transparent focus:outline-none text-lg text-gov-black dark:text-white placeholder:text-gray-400"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                            <div className="hidden sm:flex gap-2">
                                <kbd className="hidden sm:inline-block px-2 py-1 text-xs font-semibold text-gray-500 bg-gray-100 border border-gray-200 rounded-md dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">ESC</kbd>
                            </div>
                        </div>

                        {/* Results */}
                        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                            {debouncedSearchTerm && results.length > 0 && (
                                <div className="space-y-4 p-2">
                                    {results.map((group) => (
                                        <div key={group.category}>
                                            <h3 className="px-3 py-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2">
                                                {Icons[group.category] || DefaultIcon} {group.category}
                                            </h3>
                                            <ul className="space-y-1">
                                                {group.items.map((item) => (
                                                    <li key={item.id}>
                                                        <button 
                                                            onClick={() => handleResultClick(item)} 
                                                            className="w-full text-left flex justify-between items-center p-3 rounded-lg hover:bg-gov-orange/10 dark:hover:bg-gov-orange/20 hover:shadow-sm transition-all group"
                                                        >
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-semibold text-gov-black dark:text-white group-hover:text-gov-orange transition-colors truncate">
                                                                    <Highlight text={item.title} highlight={searchTerm} />
                                                                </p>
                                                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                                    <Highlight text={item.description} highlight={searchTerm} />
                                                                </p>
                                                            </div>
                                                            {item.date && (
                                                                <span className="text-xs text-gray-400 dark:text-gray-600 whitespace-nowrap ml-4 font-mono">
                                                                    {formatDate(item.date)}
                                                                </span>
                                                            )}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {debouncedSearchTerm && results.length === 0 && (
                                <div className="text-center p-16 text-gray-500 dark:text-gray-400">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                    <p className="font-medium text-lg">No results found for "{searchTerm}"</p>
                                    <p className="text-sm opacity-70 mt-1">Try searching for project names, amounts, or vendors.</p>
                                </div>
                            )}

                            {!debouncedSearchTerm && (
                                <div className="p-4">
                                    {recentSearches.length > 0 && (
                                        <div className="mb-6">
                                            <h3 className="px-2 py-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Recent Searches</h3>
                                            <div className="flex flex-wrap gap-2 px-2">
                                                {recentSearches.map(term => (
                                                    <button key={term} onClick={() => setSearchTerm(term)} className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors border border-transparent hover:border-gray-300 dark:hover:border-gray-600">
                                                        {term}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div className="px-2 py-8 text-center text-gray-400 dark:text-gray-600 text-sm">
                                        <p>Search across Projects, Ledgers, Expenses, Bills, Vendors, and more.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        {/* Footer */}
                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 px-6">
                             <div className="flex gap-4">
                                <span className="flex items-center gap-1"><kbd className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-1.5 py-0.5">↑↓</kbd> to navigate</span>
                                <span className="flex items-center gap-1"><kbd className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-1.5 py-0.5">Enter</kbd> to select</span>
                            </div>
                            <span>Contract Works Global Search</span>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
