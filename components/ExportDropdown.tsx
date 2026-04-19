import React, { useState, useRef } from "react";
import { useClickOutside } from '../hooks/useClickOutside';

// Icons
const FileDown = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" y2="3"/></svg>;
const FileSpreadsheet = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v6h6"/><path d="M8 13h1"/><path d="M15 13h1"/><path d="M8 17h1"/><path d="M15 17h1"/></svg>;
const FileText = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;
const ChevronDown = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>;

interface ExportDropdownProps {
  onExportPDF: () => void;
  onExportExcel: () => void;
  onExportCSV: () => void;
}

export const ExportDropdown: React.FC<ExportDropdownProps> = ({
  onExportPDF,
  onExportExcel,
  onExportCSV,
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useClickOutside(dropdownRef, () => setOpen(false));

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="group flex items-center gap-2 bg-white dark:bg-dark-card border border-border dark:border-dark-border text-text-secondary dark:text-dark-text-secondary font-semibold px-4 py-2 rounded-lg shadow-sm hover:border-primary dark:hover:border-dark-primary hover:text-primary dark:hover:text-dark-primary transition-all duration-200"
      >
        <FileDown className="w-[18px] h-[18px] text-current transition-colors" />
        Export
        <ChevronDown className={`w-4 h-4 text-current transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-48 origin-top-right rounded-xl shadow-xl bg-white dark:bg-dark-card border border-border dark:border-dark-border animate-fade-in z-50"
        >
          <button
            onClick={() => { onExportPDF(); setOpen(false); }}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm hover:bg-row-alt dark:hover:bg-dark-border text-text-primary dark:text-dark-text-primary"
          >
            <FileText className="w-4 h-4 text-negative" /> Export as PDF
          </button>

          <button
            onClick={() => { onExportExcel(); setOpen(false); }}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm hover:bg-row-alt dark:hover:bg-dark-border text-text-primary dark:text-dark-text-primary"
          >
            <FileSpreadsheet className="w-4 h-4 text-positive" /> Export as Excel
          </button>

          <button
            onClick={() => { onExportCSV(); setOpen(false); }}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm hover:bg-row-alt dark:hover:bg-dark-border text-text-primary dark:text-dark-text-primary"
          >
            <FileDown className="w-4 h-4 text-blue-500" /> Export as CSV
          </button>
        </div>
      )}
    </div>
  );
};
