
// Formats a number as Indian Rupees (INR)
export const formatCurrency = (amount: number | undefined | null): string => {
    if (amount === undefined || amount === null) {
        return 'Rs 0.00';
    }
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
};

// Formats a number with commas and specified decimal places
export const formatNumber = (num: number | null | undefined, decimalPlaces: number = 2): string => {
    if (num === null || num === undefined) return '0';
    return num.toLocaleString('en-IN', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
    });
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

// Get yesterday's date in YYYY-MM-DD format for input fields (Default for data entry)
export const getYesterdayDateString = (): string => {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - (offset*60*1000));
    return localDate.toISOString().split('T')[0];
};

// Returns a date string for `daysAgo` days before today
export const getDateStringDaysAgo = (daysAgo: number): string => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const offset = date.getTimezoneOffset();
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

// Removes currency symbols and returns just the numeric value
export const removeCurrencySymbol = (currencyString: string): number => {
    if (!currencyString) return 0;
    // Remove Rs, ₹, and any non-digit characters except the decimal point
    const cleaned = currencyString.replace(/[^\d.-]/g, '');
    return parseFloat(cleaned) || 0;
};
