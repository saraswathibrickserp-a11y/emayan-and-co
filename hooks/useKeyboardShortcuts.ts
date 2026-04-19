import { useEffect } from 'react';
import { Page } from '../types';
import { toast } from '../utils/toast';

interface ShortcutOptions {
    onNavigate: (page: Page) => void;
    onSearch: () => void;
    onAddNew: () => void;
    onSave: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onToggleHelp: () => void;
    onQuickAdd?: () => void;
    activePage: Page;
}

export const useKeyboardShortcuts = (options: ShortcutOptions) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const cmdPressed = isMac ? e.metaKey : e.ctrlKey;
            const target = e.target as HTMLElement;
            const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;

            // Global Esc handling
            if (e.key === 'Escape') {
                return; 
            }

            // Quick Add Menu Shortcut (+)
            if (e.key === '+' && !isInput) {
                e.preventDefault();
                options.onQuickAdd?.();
                return;
            }

            // Global Search (Cmd + K) - Work even in inputs
            if (cmdPressed && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                options.onSearch();
                return;
            }

            // Global Help (?) - Only if not in input
            if (e.key === '?' && !isInput) {
                e.preventDefault();
                options.onToggleHelp();
                return;
            }

            // Global Undo/Redo
            if (cmdPressed && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) options.onRedo();
                else options.onUndo();
                return;
            }

            // Context-Aware "Add New" (Cmd + N)
            if (cmdPressed && e.key.toLowerCase() === 'n') {
                e.preventDefault();
                options.onAddNew();
                return;
            }

            // Global Save (Cmd + S)
            if (cmdPressed && e.key.toLowerCase() === 's') {
                e.preventDefault();
                options.onSave();
                return;
            }

            // Form Ergonomics: Enter to move next, Shift+Enter to move back
            if (e.key === 'Enter' && isInput && !cmdPressed) {
                if (target.tagName === 'TEXTAREA') return;
                if (target.getAttribute('type') === 'submit') return;

                e.preventDefault();
                const form = target.closest('form');
                if (form) {
                    const inputs = Array.from(form.querySelectorAll('input:not([disabled]), select:not([disabled]), textarea:not([disabled])')) as HTMLElement[];
                    const index = inputs.indexOf(target);
                    if (index > -1) {
                        const nextIndex = e.shiftKey ? index - 1 : index + 1;
                        const nextInput = inputs[nextIndex];
                        if (nextInput) {
                            nextInput.focus();
                        } else if (!e.shiftKey) {
                            const submitBtn = form.querySelector('button[type="submit"]') as HTMLElement;
                            if (submitBtn) submitBtn.click();
                        }
                    }
                }
            }

            // Form Submit: Cmd + Enter
            if (e.key === 'Enter' && cmdPressed && isInput) {
                e.preventDefault();
                options.onSave();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [options]);
};