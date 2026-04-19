
export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastDetail {
    id: string;
    message: string;
    type: ToastType;
}

/**
 * Dispatches a global event to show a toast notification.
 * @param message The message to display in the toast.
 * @param type The type of toast (success, error, info, warning), which controls its appearance.
 */
export const toast = (message: string, type: ToastType = 'info') => {
    const event = new CustomEvent('add-toast', { 
        detail: { 
            id: crypto.randomUUID(),
            message: message, 
            type: type 
        } 
    });
    window.dispatchEvent(event);
};
