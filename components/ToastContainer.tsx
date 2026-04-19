
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ToastType } from '../utils/toast';

interface ToastMessage {
    id: string;
    message: string;
    type: ToastType;
}

const ToastIcons: Record<ToastMessage['type'], React.ReactElement> = {
    success: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
    ),
    error: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
    ),
    info: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
    ),
    warning: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
           <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
    ),
};

const Toast: React.FC<{ message: ToastMessage, onDismiss: (id: string) => void }> = ({ message, onDismiss }) => {
    useEffect(() => {
        const duration = message.type === 'error' ? 4000 : 3000;
        const timer = setTimeout(() => {
            onDismiss(message.id);
        }, duration);

        return () => clearTimeout(timer);
    }, [message.id, message.type, onDismiss]);

    const baseClasses = 'relative p-4 w-full rounded-xl flex items-center text-sm font-medium transition-all duration-300 transform overflow-hidden bg-white dark:bg-dark-card dark:backdrop-blur-lg border border-border dark:border-dark-border';
    
    const typeClasses: Record<ToastMessage['type'], string> = {
        success: 'text-positive dark:text-dark-positive shadow-lg shadow-glow-positive dark:shadow-glow-positive-dark',
        error: 'text-negative dark:text-dark-negative shadow-lg shadow-glow-negative dark:shadow-glow-negative-dark',
        info: 'text-primary dark:text-dark-primary shadow-lg shadow-glow-primary dark:shadow-glow-primary-dark',
        warning: 'text-warning dark:text-dark-warning shadow-lg shadow-glow-warning dark:shadow-glow-warning-dark',
    };
    
    const borderTypeClasses: Record<ToastMessage['type'], string> = {
        success: 'bg-positive dark:bg-dark-positive',
        error: 'bg-negative dark:bg-dark-negative',
        info: 'bg-primary dark:bg-dark-primary',
        warning: 'bg-warning dark:bg-dark-warning',
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`${baseClasses} ${typeClasses[message.type]}`}
        >
            <div className={`absolute left-0 top-0 h-full w-1 ${borderTypeClasses[message.type]}`}></div>
            <div className="flex-shrink-0 mx-3">{ToastIcons[message.type]}</div>
            <div className="flex-1 text-text-primary dark:text-dark-text-primary">{message.message}</div>
            <button onClick={() => onDismiss(message.id)} className="ml-4 -mr-1 flex-shrink-0 text-text-secondary dark:text-dark-text-secondary opacity-70 hover:opacity-100 transition-opacity">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </motion.div>
    );
};

export const ToastContainer: React.FC = () => {
    const [toast, setToast] = useState<ToastMessage | null>(null);

    const dismissToast = useCallback((id: string) => {
        setToast(currentToast => (currentToast && currentToast.id === id ? null : currentToast));
    }, []);

    useEffect(() => {
        const handleAddToast = (e: Event) => {
            const detail = (e as CustomEvent).detail as ToastMessage;
            setToast(detail);
        };

        window.addEventListener('add-toast', handleAddToast);
        return () => window.removeEventListener('add-toast', handleAddToast);
    }, []);

    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-sm px-4">
            <AnimatePresence>
                {toast && (
                    <Toast key={toast.id} message={toast} onDismiss={dismissToast} />
                )}
            </AnimatePresence>
        </div>
    );
};
