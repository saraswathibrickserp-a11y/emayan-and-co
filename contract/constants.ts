
import React from 'react';
import { GovPage, BillStatus, CommissionStatus, CommissionType, PaymentMode } from './types';

// Icons for Gov Site Sidebar
const DashboardIcon = (props: React.SVGProps<SVGSVGElement>) => React.createElement('svg', { ...props, xmlns:"http://www.w3.org/2000/svg", width:"24", height:"24", viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", strokeWidth:"2", strokeLinecap:"round", strokeLinejoin:"round" }, React.createElement('rect',{x:"3",y:"3",width:"18",height:"18",rx:"2"}), React.createElement('line',{x1:"3",y1:"9",x2:"21",y2:"9"}), React.createElement('line',{x1:"9",y1:"21",x2:"9",y2:"9"}));
const ProjectsIcon = (props: React.SVGProps<SVGSVGElement>) => React.createElement('svg', { ...props, xmlns:"http://www.w3.org/2000/svg", width:"24", height:"24", viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", strokeWidth:"2", strokeLinecap:"round", strokeLinejoin:"round" }, React.createElement('path',{d:"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"}), React.createElement('polyline',{points:"14 2 14 8 20 8"}), React.createElement('line',{x1:"16",y1:"13",x2:"8",y2:"13"}), React.createElement('line',{x1:"16",y1:"17",x2:"8",y2:"17"}));
const VendorsIcon = (props: React.SVGProps<SVGSVGElement>) => React.createElement('svg', { ...props, xmlns:"http://www.w3.org/2000/svg", width:"24", height:"24", viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", strokeWidth:"2", strokeLinecap:"round", strokeLinejoin:"round" }, React.createElement('path',{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}), React.createElement('circle',{cx:"9",cy:"7",r:"4"}), React.createElement('path',{d:"M22 21v-2a4 4 0 0 0-3-3.87"}), React.createElement('path',{d:"M16 3.13a4 4 0 0 1 0 7.75"}));
const SupervisorsIcon = (props: React.SVGProps<SVGSVGElement>) => React.createElement('svg', { ...props, xmlns:"http://www.w3.org/2000/svg", width:"24", height:"24", viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", strokeWidth:"2", strokeLinecap:"round", strokeLinejoin:"round" }, React.createElement('path',{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}), React.createElement('circle',{cx:"9",cy:"7",r:"4"}), React.createElement('path',{d:"M22 21v-2a4 4 0 0 0-3-3.87"}), React.createElement('path',{d:"M16 3.13a4 4 0 0 1 0 7.75"}));

export const GOV_NAV_ITEMS: { name: GovPage; icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactElement }[] = [
    { name: 'Dashboard', icon: DashboardIcon },
    { name: 'Projects', icon: ProjectsIcon },
    { name: 'Vendors', icon: VendorsIcon },
    { name: 'Supervisors', icon: SupervisorsIcon },
    // Other items can be added here
];

export const OTHER_EXPENSE_CATEGORIES = ['Office Supplies', 'Travel', 'Refreshments', 'Repairs', 'Utilities', 'Commission', 'Miscellaneous'];

// Added missing exports required by seed.ts
export const INITIAL_LEDGER_EXPENSE_CATEGORIES = ['Materials', 'Plant', 'Vehicle', 'Labour', 'Admin', 'Misc'];
export const INITIAL_OTHER_EXPENSE_CATEGORIES = OTHER_EXPENSE_CATEGORIES;

export const VENDOR_SERVICE_TYPES = ['Material Supplier', 'Equipment Rental', 'Vehicle Rental', 'Sub-contractor', 'Consultant', 'Other'];

export const DOCUMENT_CATEGORIES = ['Contracts', 'Invoices', 'Drawings', 'Approvals', 'Miscellaneous'];

export const BILL_TYPES = ['R.A. Bill', 'Final Bill'];
export const BILL_STATUSES = Object.values(BillStatus);
export const SUBMITTED_TO_OPTIONS = ['AE - Assistant Engineer', 'EE - Executive Engineer', 'SE - Superintending Engineer', 'CE - Chief Engineer'];

export const COMMISSION_TYPES = Object.values(CommissionType);
export const COMMISSION_STATUSES = Object.values(CommissionStatus);
export const PAYMENT_MODES = Object.values(PaymentMode);
