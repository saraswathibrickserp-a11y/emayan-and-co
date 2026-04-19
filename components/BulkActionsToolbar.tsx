import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface FloatingToolbarProps {
    selectedCount: number;
    totalCount: number;
    onClearSelection: () => void;
    onSelectAll: () => void;
    isAllSelected: boolean;
    isProcessing?: boolean;
    children: React.ReactNode;
}

const CloseIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);


export const BulkActionsToolbar: React.FC<FloatingToolbarProps> = ({
    selectedCount,
    totalCount,
    onClearSelection,
    onSelectAll,
    isAllSelected,
    isProcessing,
    children,
}) => {
    const isVisible = selectedCount > 0;
    const showSelectAllPrompt = selectedCount > 0 && !isAllSelected && selectedCount < totalCount;

    return (
        <AnimatePresence>
            {isVisible && (
                <>
                    {/* Desktop Toolbar */}
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="hidden md:block sticky top-0 z-40"
                    >
                         <div className="relative w-full bg-white/80 dark:bg-dark-card/80 backdrop-blur-lg text-text-primary dark:text-dark-text-primary rounded-xl shadow-lg border border-border dark:border-dark-border my-2">
                            <div className="flex items-center justify-between p-3 min-h-[60px]">
                                <div className="flex items-center gap-4 text-sm" aria-live="polite">
                                    <span className="font-semibold">{selectedCount} selected</span>
                                    {isAllSelected ? (
                                        <span className="font-semibold text-text-secondary dark:text-dark-text-secondary">All {totalCount} items selected.</span>
                                    ) : showSelectAllPrompt ? (
                                        <button onClick={onSelectAll} className="text-primary dark:text-dark-primary font-semibold hover:underline">
                                            Select all {totalCount}
                                        </button>
                                    ) : null}
                                    <button onClick={onClearSelection} className="text-text-secondary dark:text-dark-text-secondary hover:underline">
                                        Clear selection
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    {children}
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Mobile Toolbar */}
                    <motion.div
                        initial={{ opacity: 0, y: "100%" }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: "100%" }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        className="md:hidden fixed bottom-0 left-0 right-0 z-50 p-2"
                    >
                        <div className="relative w-full mx-auto bg-white/80 dark:bg-dark-card/80 backdrop-blur-lg text-text-primary dark:text-dark-text-primary rounded-xl shadow-lg border border-border dark:border-dark-border flex items-center justify-between p-2 min-h-[60px] touch-manipulation">
                            <div className="flex items-center gap-2 text-sm pl-2">
                                <button onClick={onClearSelection} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10" aria-label="Clear selection">
                                    <CloseIcon />
                                </button>
                                <span className="font-semibold">{selectedCount} selected</span>
                            </div>
                            <div className="flex items-center gap-1">
                                {children}
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};