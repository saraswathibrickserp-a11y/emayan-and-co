// Contract Works - Export Helpers
// Formats data for PDF, Excel, and CSV exports

export interface HeaderDetails {
    label: string;
    value: string;
}

export interface GeneratedHeader {
    excel: (string | null)[][];
    pdf: HeaderDetails[];
    csv: string;
}

/**
 * Generate project header information for exports
 * Used in PDF, Excel, and CSV exports
 */
export const generateProjectHeader = (
    project: any, // Project type
    reportTitle: string,
    filters?: Record<string, string | number>
): GeneratedHeader => {
    const generatedOn = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });

    // Header Details for PDF and Excel
    const headerDetails: HeaderDetails[] = [
        { label: "Project Name", value: project.name || "N/A" },
        { label: "Project ID", value: project.id || "N/A" },
        { label: "Location", value: project.location || "N/A" },
        { label: "Report Type", value: reportTitle },
        { label: "Report Date", value: generatedOn },
    ];

    // Add filters if present
    if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
            headerDetails.push({
                label: `Filter: ${key}`,
                value: String(value)
            });
        });
    }

    // Excel: Well-structured key-value pairs
    const excel: (string | null)[][] = headerDetails.map(d => [d.label, d.value]);
    excel.push([]); // Add a blank row for spacing

    // PDF: Same structure, used by jspdf-autotable
    const pdf = headerDetails;

    // CSV: A simple, readable header block
    const csv = headerDetails.map(d => `"${d.label}","${d.value}"`).join('\n') + '\n\n';

    return { excel, pdf, csv };
};
