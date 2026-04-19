
// Add declaration for CDN-loaded library
declare var XLSX: any;

/**
 * Reads and converts an Excel or CSV file to a JSON array.
 * @param file The file to parse.
 * @returns A promise that resolves with an array of JSON objects.
 */
export const parseExcelFile = async (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const firstSheet = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheet];
        // Using defval: null helps distinguish empty cells from non-existent ones
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null });
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Helper to check if the imported data matches the "Unified Stock Register" format.
 * Looks for "Type" and "Balance Quantity" columns.
 */
export const checkUnifiedStockRegisterFormat = (data: any[]): boolean => {
    if (!data || data.length === 0) return false;
    const firstRow = data[0];
    const keys = Object.keys(firstRow).map(k => k.toLowerCase().trim());
    
    const hasType = keys.includes('type');
    const hasBalance = keys.some(k => k.includes('balance quantity') || k.includes('balance') || k === 'bal qty');
    
    return hasType && hasBalance;
};

/**
 * Parses a date from a spreadsheet cell, handling various formats.
 * @param cell The cell value (can be Date object, number, or string).
 * @returns A date string in 'YYYY-MM-DD' format, or null if invalid.
 */
export const parseDateCell = (cell: any): string | null => {
    if (cell === null || cell === undefined || String(cell).trim() === '') return null;

    // 1. From XLSX with cellDates: true (JS Date object)
    if (cell instanceof Date) {
        if (!isNaN(cell.getTime())) {
            // Adjust for timezone offset to get the correct local date
            const adjustedDate = new Date(cell.getTime() - cell.getTimezoneOffset() * 60000);
            return adjustedDate.toISOString().split('T')[0];
        }
    }

    // 2. From Excel's numeric date format
    if (typeof cell === 'number') {
        // Excel's epoch starts on 1900-01-01, but has a bug treating 1900 as a leap year.
        // It's safer to use an epoch of 1899-12-30.
        const excelEpoch = new Date(Date.UTC(1899, 11, 30));
        const date = new Date(excelEpoch.getTime() + cell * 86400000);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
        }
    }

    // 3. From a string
    if (typeof cell === 'string') {
        const trimmed = cell.trim();
        if (!trimmed) return null;

        let date: Date | null = null;

        // Try YYYY-MM-DD or YYYY/MM/DD
        let match = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
        if (match) {
            const [_, year, month, day] = match.map(Number);
            date = new Date(year, month - 1, day);
        }

        // Try DD-MM-YYYY or DD/MM/YYYY
        if (!date) {
            match = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
            if (match) {
                const [_, day, month, year] = match.map(Number);
                date = new Date(year, month - 1, day);
            }
        }
        
        // Final fallback for other JS-parsable formats
        if (!date) {
            date = new Date(trimmed);
        }
        
        if (date && !isNaN(date.getTime())) {
            // Adjust for timezone offset
            const adjustedDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
            return adjustedDate.toISOString().split('T')[0];
        }
    }

    return null;
};
