
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppStateHook, Page, SearchResultGroup } from '../types';
import { useDebounce } from '../hooks/useDebounce';
import { performSearch } from '../utils/search';
import { formatDate } from '../utils/formatters';

interface GlobalSearchProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    setActivePage: (page: Page) => void;
}

const RECENT_SEARCHES_KEY = 'flyAshErpRecentSearches';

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
                    <span key={i} className="font-bold text-primary dark:text-dark-primary bg-primary/10 dark:bg-dark-primary/20 rounded-sm px-0.5">
                        {part}
                    </span>
                ) : (
                    part
                )
            )}
        </span>
    );
};

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ isOpen, onClose, appState, setActivePage }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<SearchResultGroup[]>([]);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [activeIndex, setActiveIndex] = useState(-1);
    const debouncedSearchTerm = useDebounce(searchTerm, 250);
    const inputRef = useRef<HTMLInputElement>(null);

    const flattenedResults = useMemo(() => {
        return results.flatMap(group => group.items);
    }, [results]);

    useEffect(() => {
        if (isOpen) {
            setSearchTerm('');
            setActiveIndex(-1);
            setTimeout(() => inputRef.current?.focus(), 50);
            try {
                const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
                setRecentSearches(stored ? JSON.parse(stored) : []);
            } catch (e) {
                setRecentSearches([]);
            }
        }
    }, [isOpen]);

    useEffect(() => {
        if (debouncedSearchTerm && appState.state) {
            setResults(performSearch(debouncedSearchTerm, appState.state));
            setActiveIndex(0); // Auto-select first result
        } else {
            setResults([]);
            setActiveIndex(-1);
        }
    }, [debouncedSearchTerm, appState.state]);
    
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex(prev => (prev < flattenedResults.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex(prev => (prev > 0 ? prev - 1 : prev));
        } else if (e.key === 'Enter' && activeIndex >= 0) {
            e.preventDefault();
            const selectedItem = flattenedResults[activeIndex];
            if (selectedItem) handleResultClick(selectedItem.navigateTo);
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    const addToRecentSearches = (term: string) => {
        if (!term) return;
        const newRecent = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
        setRecentSearches(newRecent);
        try {
            localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(newRecent));
        } catch (e) {}
    };

    const handleResultClick = (page: Page) => {
        addToRecentSearches(searchTerm);
        setActivePage(page);
        onClose();
    };
    
    const categoryIcons: Record<string, React.ReactNode> = {
        'Sales': <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>,
        'Inventory (Purchases)': <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.16"/></svg>,
        'Production': <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/><path d="M9 10h6"/><path d="M9 6h6"/></svg>,
        'Expenses': <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>,
        'Vendors': <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    };

    const quickActions: { label: string, page: Page, icon: React.ReactNode }[] = [
        { label: 'Add New Purchase', page: 'Inventory (Purchases)', icon: categoryIcons['Inventory (Purchases)'] },
        { label: 'Add New Production', page: 'Production', icon: categoryIcons['Production'] },
        { label: 'Add New Sale', page: 'Sales', icon: categoryIcons['Sales'] },
        { label: 'Add New Expense', page: 'Expenses', icon: categoryIcons['Expenses'] },
    ];

    let resultCounter = 0;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 bg-black/50 z-50 flex justify-center pt-20 sm:pt-24 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="relative w-full max-w-2xl bg-white/80 dark:bg-dark-card/80 backdrop-blur-xl border border-border dark:border-dark-border rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[70vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-4 border-b border-border dark:border-dark-border flex items-center gap-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-text-secondary dark:text-dark-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Search sales, expenses, vendors..."
                                className="w-full bg-transparent focus:outline-none text-text-primary dark:text-dark-text-primary placeholder:text-text-secondary dark:placeholder:text-dark-text-secondary"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={handleKeyDown}
                            />
                        </div>

                        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                            {debouncedSearchTerm && results.length > 0 && (
                                <div className="space-y-2">
                                    {results.map((group) => (
                                        <div key={group.category}>
                                            <h3 className="px-3 py-2 text-[10px] font-black text-text-secondary dark:text-dark-text-secondary uppercase tracking-[0.2em] flex items-center gap-2">
                                                {group.category}
                                            </h3>
                                            <ul className="space-y-1">
                                                {group.items.map((item) => {
                                                    const currentIndex = resultCounter++;
                                                    const isSelected = activeIndex === currentIndex;
                                                    return (
                                                        <li key={item.id}>
                                                            <button 
                                                                onClick={() => handleResultClick(item.navigateTo)} 
                                                                onMouseEnter={() => setActiveIndex(currentIndex)}
                                                                className={`w-full text-left flex justify-between items-center p-3 rounded-xl transition-all ${isSelected ? 'bg-primary dark:bg-dark-primary text-white shadow-lg scale-[1.02]' : 'hover:bg-gray-100 dark:hover:bg-dark-border'}`}
                                                            >
                                                                <div className="flex-1">
                                                                    <p className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-text-primary dark:text-dark-text-primary'}`}>
                                                                        {isSelected ? item.title : <Highlight text={item.title} highlight={searchTerm} />}
                                                                    </p>
                                                                    <p className={`text-xs ${isSelected ? 'text-white/80' : 'text-text-secondary dark:text-dark-text-secondary'}`}>
                                                                        {isSelected ? item.description : <Highlight text={item.description} highlight={searchTerm} />}
                                                                    </p>
                                                                </div>
                                                                {item.date && <span className={`text-[10px] font-mono font-bold ${isSelected ? 'text-white/60' : 'text-text-secondary'}`}>{formatDate(item.date)}</span>}
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {!debouncedSearchTerm && (
                                <div className="space-y-4">
                                    {recentSearches.length > 0 && (
                                        <div>
                                            <h3 className="px-3 py-2 text-xs font-bold text-text-secondary uppercase tracking-widest">Recent Searches</h3>
                                            <div className="flex flex-wrap gap-2 p-2">
                                                {recentSearches.map(term => (
                                                    <button key={term} onClick={() => setSearchTerm(term)} className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-dark-border text-text-primary dark:text-dark-text-primary rounded-lg hover:bg-primary hover:text-white transition-all">{term}</button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div>
                                        <h3 className="px-3 py-2 text-xs font-bold text-text-secondary uppercase tracking-widest">Quick Actions</h3>
                                        <ul className="space-y-1 p-2">
                                            {quickActions.map(action => (
                                                <li key={action.label}>
                                                    <button onClick={() => handleResultClick(action.page)} className="w-full flex items-center gap-3 p-3 text-left rounded-xl hover:bg-primary/10 dark:hover:bg-dark-primary/20 transition-all text-text-primary dark:text-dark-text-primary group">
                                                        <span className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">{action.icon}</span>
                                                        <span className="text-sm font-bold">{action.label}</span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="p-3 border-t border-border dark:border-dark-border bg-gray-50/50 dark:bg-black/20 flex justify-between items-center text-[10px] text-text-secondary uppercase tracking-widest font-bold">
                            <div className="flex gap-4">
                                <span className="flex items-center gap-1"><kbd className="bg-white dark:bg-dark-card px-1 rounded border">↑↓</kbd> Navigate</span>
                                <span className="flex items-center gap-1"><kbd className="bg-white dark:bg-dark-card px-1 rounded border">↵</kbd> Select</span>
                            </div>
                            <span className="flex items-center gap-1"><kbd className="bg-white dark:bg-dark-card px-1 rounded border">ESC</kbd> Close</span>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};