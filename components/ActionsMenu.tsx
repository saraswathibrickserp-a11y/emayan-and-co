
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { useClickOutside } from '../hooks/useClickOutside';

export interface ActionMenuItem {
    label: string;
    icon: React.ReactNode;
    action: () => void;
    disabled?: boolean;
    type?: 'item';
    className?: string;
}

export interface ActionMenuDivider {
    type: 'divider';
}

type ActionMenuContent = ActionMenuItem | ActionMenuDivider;

interface ActionsMenuProps {
    items: ActionMenuContent[];
    isOpen: boolean;
    onToggle: (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void;
    onClose: () => void;
}

export const ActionsMenu: React.FC<ActionsMenuProps> = ({ items, isOpen, onToggle, onClose }) => {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
    const [originClass, setOriginClass] = useState('origin-top-right');

    const closeMenu = () => {
      onClose();
    };

    useClickOutside(menuRef, (event) => {
        if (buttonRef.current && buttonRef.current.contains(event.target as Node)) {
            return;
        }
        closeMenu();
    });

    useLayoutEffect(() => {
        if (isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            const windowWidth = window.innerWidth;
            const menuHeight = 280;

            const style: React.CSSProperties = {
                position: 'fixed',
                zIndex: 100,
            };

            if (rect.bottom + menuHeight > windowHeight && rect.top > menuHeight) {
                style.bottom = `${windowHeight - rect.top}px`;
                setOriginClass('origin-bottom-right');
            } else {
                style.top = `${rect.bottom + 4}px`;
                setOriginClass('origin-top-right');
            }

            style.right = `${windowWidth - rect.right}px`;
            setMenuStyle(style);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [onClose]);

    const menuContent = (
        <div
            ref={menuRef}
            className={`w-56 bg-white dark:bg-[#1E1E1E] rounded-xl shadow-2xl border border-border dark:border-dark-border z-[100] p-2 ${originClass}`}
            style={menuStyle}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
        >
            {items.map((item, index) =>
                item.type === 'divider' ? <div key={`d-${index}`} className="h-px bg-border dark:bg-dark-border my-2 mx-2" /> : (
                    <button
                        key={item.label}
                        onClick={(e) => { 
                            e.preventDefault();
                            e.stopPropagation();
                            try {
                                item.action(); 
                            } catch (err) {
                                console.error('[ActionsMenu] Error in action:', err);
                            }
                            onClose(); 
                        }}
                        disabled={item.disabled}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm text-left rounded-md transition-all duration-200 hover:bg-primary dark:hover:bg-dark-primary hover:text-white dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-transparent dark:disabled:bg-transparent disabled:text-text-secondary dark:disabled:text-dark-text-secondary ${item.className || 'text-text-primary dark:text-dark-text-primary'}`}
                    >
                        <span className="w-4 h-4">{item.icon}</span>
                        <span>{item.label}</span>
                    </button>
                )
            )}
        </div>
    );

    return (
        <div className="relative inline-block">
            <button
                ref={buttonRef}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggle(e);
                }}
                className="p-1 rounded-full text-text-secondary dark:text-dark-text-secondary hover:bg-gray-500/10 transition-colors"
                aria-label="Open actions menu"
                aria-haspopup="true"
                aria-expanded={isOpen}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />
                </svg>
            </button>
            {isOpen && buttonRef.current && buttonRef.current.offsetParent !== null && createPortal(menuContent, document.body)}
        </div>
    );
};
