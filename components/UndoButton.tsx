import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UndoableAction } from '../types';

interface UndoRedoControlsProps {
    undoStack: UndoableAction[];
    canUndo: boolean;
    undoLastAction: () => void;
    canRedo: boolean;
    redoLastAction: () => void;
}

const UndoIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7v6h6" />
        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
    </svg>
);

const RedoIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 7v6h-6" />
        <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
    </svg>
);


const TimeAgo: React.FC<{ timestamp: string }> = ({ timestamp }) => {
    const now = new Date();
    const actionDate = new Date(timestamp);
    const seconds = Math.floor((now.getTime() - actionDate.getTime()) / 1000);

    if (seconds < 2) return <span>just now</span>;
    if (seconds < 60) return <span>{seconds}s ago</span>;
    if (seconds < 3600) return <span>{Math.floor(seconds / 60)}m ago</span>;
    return <span>{actionDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>;
};

export const UndoRedoControls: React.FC<UndoRedoControlsProps> = ({ undoStack, canUndo, undoLastAction, canRedo, redoLastAction }) => {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <AnimatePresence>
            {(canUndo || canRedo) && (
                <motion.div
                    className="relative flex items-center"
                    onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                    <AnimatePresence>
                        {isHovered && canUndo && undoStack.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                className="absolute bottom-full right-0 mb-3 w-72 bg-white/80 dark:bg-dark-card/80 backdrop-blur-xl border border-border dark:border-dark-border rounded-xl shadow-2xl p-2"
                            >
                                <h4 className="text-xs font-bold uppercase text-text-secondary dark:text-dark-text-secondary px-2 pt-1 pb-2">Undo History</h4>
                                <ul className="space-y-1">
                                    {undoStack.map((action, index) => (
                                        <li key={action.id} className={`text-sm px-2 py-1.5 rounded-md flex justify-between items-center ${index === 0 ? 'bg-black/5 dark:bg-white/10' : 'bg-transparent'}`}>
                                            <span className="truncate pr-2 text-text-primary dark:text-dark-text-primary">{action.description}</span>
                                            <span className="text-xs text-text-secondary dark:text-dark-text-secondary flex-shrink-0"><TimeAgo timestamp={action.timestamp} /></span>
                                        </li>
                                    ))}
                                </ul>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="flex items-center gap-0.5 p-1 bg-secondary dark:bg-dark-card rounded-full shadow-lg">
                        <button
                            onClick={undoLastAction}
                            disabled={!canUndo}
                            className="text-white dark:text-dark-text-primary p-2 rounded-full transition-colors duration-200 hover:bg-black/20 dark:hover:bg-white/10 disabled:text-white/40 dark:disabled:text-dark-text-primary/40 disabled:bg-transparent disabled:cursor-not-allowed"
                            aria-label="Undo last action"
                            title="Undo (Ctrl+Z)"
                        >
                            <UndoIcon />
                        </button>

                        <div className="w-px h-5 bg-white/20 dark:bg-dark-border/50"></div>

                        <button
                            onClick={redoLastAction}
                            disabled={!canRedo}
                            className="text-white dark:text-dark-text-primary p-2 rounded-full transition-colors duration-200 hover:bg-black/20 dark:hover:bg-white/10 disabled:text-white/40 dark:disabled:text-dark-text-primary/40 disabled:bg-transparent disabled:cursor-not-allowed"
                            aria-label="Redo last action"
                            title="Redo (Ctrl+Y)"
                        >
                            <RedoIcon />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
