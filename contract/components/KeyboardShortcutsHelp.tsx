
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface KeyboardShortcutsHelpProps {
    className?: string;
}

export const KeyboardShortcutsHelp: React.FC<KeyboardShortcutsHelpProps> = ({ className = "absolute top-0 right-0 z-10" }) => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.altKey && e.key.toLowerCase() === 'h') {
                e.preventDefault();
                setIsOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <div className={className}>
            <button 
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="text-gray-400 hover:text-gov-orange transition-colors p-1"
                title="Keyboard Shortcuts (Alt + H)"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 text-sm z-50"
                    >
                        <h4 className="font-bold text-gov-black dark:text-white mb-3 border-b dark:border-gray-700 pb-2">Keyboard Shortcuts</h4>
                        <div className="space-y-2 text-gray-600 dark:text-gray-300">
                            <div className="flex justify-between"><span>Next Field</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Enter</kbd></div>
                            <div className="flex justify-between"><span>Add Entry</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Ctrl+Enter</kbd></div>
                            <div className="flex justify-between"><span>Save All</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Shift+Enter</kbd></div>
                            <div className="flex justify-between"><span>Clear Field</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Ctrl+Bksp</kbd></div>
                            <div className="flex justify-between"><span>Duplicate</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Ctrl+D</kbd></div>
                            <div className="flex justify-between"><span>Edit Row</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Enter</kbd></div>
                            <div className="flex justify-between"><span>Delete Row</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Del</kbd></div>
                            <div className="flex justify-between"><span>Close</span> <kbd className="bg-gray-100 dark:bg-gray-700 px-1 rounded">Esc</kbd></div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
