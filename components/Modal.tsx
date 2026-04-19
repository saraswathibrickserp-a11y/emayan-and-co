import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    footer: React.ReactNode;
    size?: ModalSize;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, subtitle, icon, children, footer, size = '6xl' }) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
            
            const firstInput = modalRef.current?.querySelector('input:not([type="hidden"]), select, textarea, button:not([aria-label="Close modal"])') as HTMLElement;
            if (firstInput) firstInput.focus();

            return () => {
                window.removeEventListener('keydown', handleKeyDown);
                document.body.style.overflow = 'auto';
            };
        }
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const sizeClasses: Record<ModalSize, string> = {
        sm: 'md:max-w-sm',
        md: 'md:max-w-md',
        lg: 'md:max-w-lg',
        xl: 'md:max-w-xl',
        '2xl': 'md:max-w-2xl',
        '3xl': 'md:max-w-3xl',
        '4xl': 'md:max-w-4xl',
        '5xl': 'md:max-w-5xl',
        '6xl': 'md:max-w-6xl',
    };

    return createPortal(
        <div
            className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-0 md:p-4 backdrop-blur-md"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
        >
            <div
                ref={modalRef}
                className={`relative bg-white dark:bg-dark-card/80 dark:backdrop-blur-2xl w-full h-full md:h-auto ${sizeClasses[size]} md:max-h-[90vh] rounded-none md:rounded-2xl shadow-2xl border-none md:border border-border dark:md:border-dark-border flex flex-col focus:outline-none`}
                onClick={e => e.stopPropagation()}
                tabIndex={-1}
            >
                {/* Header */}
                <div className="flex-shrink-0 p-4 md:p-6 border-b border-border dark:border-dark-border flex items-center justify-between sticky top-0 bg-gray-50 dark:bg-dark-card/80 z-10 rounded-t-none md:rounded-t-2xl">
                    <div className="flex items-center gap-3 md:gap-4">
                        {icon && <div className="text-primary dark:text-dark-primary h-6 w-6 md:h-auto md:w-auto">{icon}</div>}
                        <div>
                            <h2 id="modal-title" className="text-lg md:text-xl font-bold font-display text-text-primary dark:text-dark-text-primary">{title}</h2>
                            {subtitle && <p className="text-sm text-text-secondary dark:text-dark-text-secondary -mt-1">{subtitle}</p>}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 md:p-1.5 rounded-full text-text-secondary dark:text-dark-text-secondary hover:bg-gray-500/10 transition-colors focus:ring-2 focus:ring-primary/50 outline-none h-10 w-10 md:h-auto md:w-auto" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto custom-scrollbar">
                    {children}
                </div>

                {/* Footer */}
                <div className="flex-shrink-0 p-4 md:p-5 bg-gray-50 dark:bg-black/20 rounded-b-none md:rounded-b-2xl border-t border-border dark:border-dark-border flex flex-col-reverse sm:flex-row sm:justify-end items-center gap-3 sticky bottom-0 z-10">
                    {footer}
                </div>
            </div>
        </div>,
        document.body
    );
};