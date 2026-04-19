
// Formats a number as Indian Rupees (INR) using 'Rs.' prefix instead of symbol for better export support.
export const formatCurrency = (amount: number | undefined | null): string => {
    if (amount === undefined || amount === null) {
        return 'Rs 0.00';
    }
    const formatted = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
    return `Rs ${formatted}`;
};

// Compact currency formatter for dashboards (e.g., Rs 1.2L, Rs 50K)
export const formatCompactCurrency = (amount: number | undefined | null): string => {
    if (amount === undefined || amount === null) return 'Rs 0';
    
    const absAmount = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';

    if (absAmount >= 10000000) {
        return `${sign}Rs ${(absAmount / 10000000).toFixed(2)}Cr`;
    }
    if (absAmount >= 100000) {
        return `${sign}Rs ${(absAmount / 100000).toFixed(2)}L`;
    }
    if (absAmount >= 1000) {
        return `${sign}Rs ${(absAmount / 1000).toFixed(1)}K`;
    }
    return `${sign}Rs ${absAmount.toFixed(0)}`;
};

// Formats a number with commas and specified decimal places
export const formatNumber = (num: number, decimalPlaces: number = 2): string => {
    return num.toLocaleString('en-IN', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
    });
};

// Compact number formatter (e.g., 5.2K, 1.1M)
export const formatCompactNumber = (num: number): string => {
    const absNum = Math.abs(num);
    if (absNum >= 10000000) return (num / 10000000).toFixed(1) + 'Cr';
    if (absNum >= 100000) return (num / 100000).toFixed(1) + 'L';
    if (absNum >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
};

// Formats a date string (YYYY-MM-DD) to DD-MM-YYYY
export const formatDate = (dateString: string): string => {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}-${month}-${year}`;
};

// Get today's date in YYYY-MM-DD format for input fields
export const getTodayDateString = (): string => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - (offset*60*1000));
    return localToday.toISOString().split('T')[0];
};

// Returns a date string for `daysAgo` days before today
export const getDateStringDaysAgo = (daysAgo: number): string => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const offset = date.getTimezoneOffset();
    // FIX: Changed today.getTime() to date.getTime() to correctly reference the local date variable
    const localDate = new Date(date.getTime() - (offset*60*1000));
    return localDate.toISOString().split('T')[0];
};

// Converts a Date object to a 'YYYY-MM-DD' string respecting the local timezone.
export const toYYYYMMDD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};
