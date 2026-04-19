
import React, { useEffect, useCallback, useState } from 'react';

interface KeyboardEntryOptions<T> {
    onAdd?: () => void;
    onSubmit?: () => void;
    onClose?: () => void;
    onEdit?: (item: T) => void;
    onDelete?: (item: T) => void;
    onDuplicate?: (item: T) => void;
    listItems?: T[];
}

export const useKeyboardEntry = <T>(
    containerRef: React.RefObject<HTMLElement>,
    options: KeyboardEntryOptions<T>
) => {
    const [selectedIndex, setSelectedIndex] = useState<number>(-1);

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        const target = e.target as HTMLElement;
        const isInput = target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA';
        
        // 1. Shortcuts
        
        // ESC -> Close
        if (e.key === 'Escape') {
            if (options.onClose) {
                options.onClose();
                e.preventDefault();
                return;
            }
        }

        // Ctrl + Backspace -> Clear Field
        if (e.ctrlKey && e.key === 'Backspace' && isInput) {
            const input = target as HTMLInputElement;
            input.value = '';
            const event = new Event('input', { bubbles: true });
            input.dispatchEvent(event);
            e.preventDefault();
            return;
        }

        // Shift + Enter -> Submit All / Close
        if (e.shiftKey && e.key === 'Enter') {
            if (options.onSubmit) {
                e.preventDefault();
                options.onSubmit();
                return;
            }
        }

        // Ctrl + Enter -> Add Item (Continuous Entry)
        if (e.ctrlKey && e.key === 'Enter') {
            if (options.onAdd) {
                e.preventDefault();
                options.onAdd();
                return;
            }
        }

        // Ctrl + D -> Duplicate (Global context)
        if (e.ctrlKey && e.key === 'd') {
            e.preventDefault();
            // Duplicate currently focused list item OR the one tracked by state (if implemented)
            // For now, relies on focus or explicit selection if we add that later.
            // We'll support duplicating the item if a list item is focused via data attribute
            if (target.dataset.listIndex && options.listItems && options.onDuplicate) {
                 const idx = parseInt(target.dataset.listIndex);
                 if (options.listItems[idx]) options.onDuplicate(options.listItems[idx]);
            }
            return;
        }

        // 2. Navigation (Enter acts as Tab)
        if (e.key === 'Enter' && !e.ctrlKey && !e.shiftKey) {
            if (target.tagName === 'BUTTON') return;
            if (target.tagName === 'TEXTAREA') return; 

            e.preventDefault();
            const focusable = Array.from(
                containerRef.current?.querySelectorAll('input, select, textarea, button[type="submit"], [tabindex]:not([tabindex="-1"])') || []
            ) as HTMLElement[];
            
            const index = focusable.indexOf(target);
            if (index > -1 && index < focusable.length - 1) {
                focusable[index + 1].focus();
            }
        }

        // Arrow Navigation between fields
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            // Skip if in Number Input (allow increment/decrement)
            if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'number') {
                return; 
            }
            // Skip if in Select (allow option selection)
            if (target.tagName === 'SELECT' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
               return;
            }

            e.preventDefault();
            const focusable = Array.from(
                containerRef.current?.querySelectorAll('input, select, textarea') || []
            ) as HTMLElement[];
            
            const index = focusable.indexOf(target);
            if (index === -1) return;

            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                if (index < focusable.length - 1) focusable[index + 1].focus();
            } else {
                if (index > 0) focusable[index - 1].focus();
            }
        }
        
        // List Item Selection (Delete, Enter to edit)
        if (target.dataset.listIndex) {
            const idx = parseInt(target.dataset.listIndex);
            
            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                if (options.listItems && options.listItems[idx] && options.onDelete) {
                    options.onDelete(options.listItems[idx]);
                }
            }
            
            if (e.key === 'Enter') {
                e.preventDefault();
                if (options.listItems && options.listItems[idx] && options.onEdit) {
                    options.onEdit(options.listItems[idx]);
                }
            }
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = containerRef.current?.querySelector(`[data-list-index="${idx + 1}"]`) as HTMLElement;
                if (next) next.focus();
            }
            
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prev = containerRef.current?.querySelector(`[data-list-index="${idx - 1}"]`) as HTMLElement;
                if (prev) prev.focus();
            }
        }

    }, [containerRef, options]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        el.addEventListener('keydown', handleKeyDown);
        return () => {
            el.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleKeyDown, containerRef]);

    return {
        selectedIndex,
        setSelectedIndex
    };
};
