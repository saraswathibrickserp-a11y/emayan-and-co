
import React, { useState } from 'react';
import { ActivityLogEntry } from '../types';

interface ActivityLogProps {
    log: ActivityLogEntry[];
}

export const ActivityLog: React.FC<ActivityLogProps> = ({ log }) => {
    const [isOpen, setIsOpen] = useState(false);

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="bg-primary dark:bg-dark-primary text-white p-3 rounded-full shadow-lg hover:shadow-glow-primary dark:hover:shadow-glow-primary-dark transition-all duration-300 hover:scale-105 flex items-center"
                aria-label="Open Activity Log"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
            </button>
        );
    }

    return (
        <div className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm" onClick={() => setIsOpen(false)}>
            <div 
                className="fixed top-0 right-0 h-full w-full max-w-md bg-content-area/80 dark:bg-dark-background/80 text-text-secondary dark:text-dark-text-secondary shadow-2xl z-50 flex flex-col overflow-hidden border-l border-border dark:border-dark-border backdrop-blur-xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="p-4 bg-content-area/50 dark:bg-dark-background/50 flex justify-between items-center flex-shrink-0 border-b border-border dark:border-dark-border">
                    <h3 className="font-bold text-text-primary dark:text-dark-text-primary">Activity Log (Last {log.length})</h3>
                    <button onClick={() => setIsOpen(false)} className="text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary text-2xl" aria-label="Close Activity Log">&times;</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 text-sm space-y-3">
                    {log.length === 0 && <p className="text-center text-text-secondary dark:text-dark-text-secondary mt-8">No activities recorded yet.</p>}
                    {log.map(entry => (
                        <div key={entry.id} className="pb-3 border-b border-border dark:border-dark-border last:border-b-0">
                            <div className="flex justify-between items-center mb-1">
                                 <span className="bg-primary/10 dark:bg-dark-primary/20 text-primary dark:text-dark-primary text-xs font-bold mr-2 px-2.5 py-0.5 rounded-full">{entry.type}</span> 
                                <span className="text-text-secondary dark:text-dark-text-secondary text-[11px]">{new Date(entry.timestamp).toLocaleString()}</span>
                            </div>
                            <p className="text-text-primary dark:text-dark-text-primary">{entry.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};