import React from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    children: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    variant?: 'primary' | 'destructive';
    isConfirming?: boolean;
}

const AlertIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
       <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
);


export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    children,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'primary',
    isConfirming = false,
}) => {

    const confirmButtonClasses = {
        primary: "bg-primary text-white hover:bg-primary-hover hover:shadow-glow-primary dark:hover:shadow-glow-primary-dark",
        destructive: "bg-negative text-white hover:bg-red-600 hover:shadow-glow-negative dark:hover:shadow-glow-negative-dark",
    };
    
    const primaryButtonBase = "w-full sm:w-auto flex justify-center items-center font-semibold py-2.5 px-6 rounded-lg transition-all duration-300 shadow-md transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none";
    const secondaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-white dark:bg-dark-border border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-medium px-6 py-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border/80 transition-colors";


    const footer = (
        <>
            <button type="button" onClick={onClose} className={secondaryButtonClasses} disabled={isConfirming}>
                {cancelText}
            </button>
            <button
                type="button"
                onClick={onConfirm}
                className={`${primaryButtonBase} ${confirmButtonClasses[variant]}`}
                disabled={isConfirming}
            >
                {isConfirming ? <Spinner /> : confirmText}
            </button>
        </>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            icon={<AlertIcon />}
            size="md"
            footer={footer}
        >
            <div className="text-sm text-text-secondary dark:text-dark-text-secondary">
                {children}
            </div>
        </Modal>
    );
};