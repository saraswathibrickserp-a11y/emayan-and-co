// Toast notifications for Contract ERP
type ToastType = 'success' | 'error' | 'warning' | 'info';

export const toast = (message: string, type: ToastType = 'info'): void => {
    console.log(`[${type.toUpperCase()}] ${message}`);
    
    // Use browser's native notification if available
    if (typeof window !== 'undefined' && 'showNotification' in window) {
        try {
            const event = new CustomEvent('toast', {
                detail: { message, type }
            });
            window.dispatchEvent(event);
        } catch (e) {
            console.error('Toast notification failed:', e);
        }
    }
};

export const showSuccessToast = (message: string): void => toast(message, 'success');
export const showErrorToast = (message: string): void => toast(message, 'error');
export const showWarningToast = (message: string): void => toast(message, 'warning');
export const showInfoToast = (message: string): void => toast(message, 'info');
