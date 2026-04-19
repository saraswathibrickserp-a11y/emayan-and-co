import React from 'react';
import { Recipe, OpeningStock, Page, ExpenseCategory, CompanyProfile, LabourType } from './types';

// PAVER ERP MATERIALS (9 specific to paver blocks)
export const PAVER_MATERIALS: string[] = [
    'Half Jalli',
    'Quarter Jalli',
    'Dust',
    'Chemical',
    'Colour Powder - Red',
    'Colour Powder - Grey',
    'Colour Powder - Black',
    'Colour Powder - Yellow',
    'Cement',
];

// PAVER EXPENSE CATEGORIES (Using standard Fly Ash categories)
export const PAVER_EXPENSE_CATEGORIES: ExpenseCategory[] = ['Snacks', 'Current Bill', 'Workers Salary', 'Lorry Drivers Salary', 'Lorry Rent', 'Worker’s Transport Fare', 'Brick Damage', 'Others'];

// PAVER RECIPE (Default for new pavers)
export const INITIAL_PAVER_RECIPE: Recipe = {
    'Half Jalli': 0.6,
    'Quarter Jalli': 0.4,
    'Dust': 0.3,
    'Chemical': 0.05,
    'Colour Powder - Red': 0.02,
    'Colour Powder - Grey': 0.0,
    'Colour Powder - Black': 0.0,
    'Colour Powder - Yellow': 0.0,
    'Cement': 0.15,
};

// PAVER OPENING STOCK
export const INITIAL_PAVER_OPENING_STOCK: OpeningStock = {
    'Half Jalli': { quantity: 0, price: 0 },
    'Quarter Jalli': { quantity: 0, price: 0 },
    'Dust': { quantity: 0, price: 0 },
    'Chemical': { quantity: 0, price: 0 },
    'Colour Powder - Red': { quantity: 0, price: 0 },
    'Colour Powder - Grey': { quantity: 0, price: 0 },
    'Colour Powder - Black': { quantity: 0, price: 0 },
    'Colour Powder - Yellow': { quantity: 0, price: 0 },
    'Cement': { quantity: 0, price: 0 },
};

// PAVER COMPANY DETAILS
export const INITIAL_PAVER_COMPANY_PROFILE: CompanyProfile = {
    name: "Paver Block Manufacturing Unit",
    ownerName: "",
    mobile: "+91-9876543210",
    whatsapp: "",
    address: "Manufacturing Unit Address",
    gst: "33BIUPK9956J1ZC",
    logo: "",
};

// PAVER LABOUR TYPES
export const PAVER_LABOUR_TYPE_OPTIONS: LabourType[] = [
    'Nil',
    'Loading & Unloading',
    'Loading',
    'Unloading',
    'Crane',
];

// PAVER NAVIGATION ITEMS
export const PAVER_NAV_ITEMS: { name: Page; icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactElement }[] = [
    { name: 'General (All)', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('circle', { cx: "12", cy: "12", r: "9" }), React.createElement('path', { d: "M2 12h20" }), React.createElement('path', { d: "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" })) },
    { name: 'Dashboard', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('rect', { x: "3", y: "3", width: "18", height: "18", rx: "2" }), React.createElement('line', { x1: "3", y1: "9", x2: "21", y2: "9" }), React.createElement('line', { x1: "9", y1: "21", x2: "9", y2: "9" })) },
    { name: 'Inventory (Purchases)', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" }), React.createElement('path', { d: "m3.3 8 8.7 5 8.7-5" }), React.createElement('path', { d: "M12 22V12" })) },
    { name: 'Production', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M3 21h18" }), React.createElement('path', { d: "M6 21V7L12 4l6 3v14" })) },
    { name: 'Sales', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M3 3v18h18" }), React.createElement('path', { d: "m19 9-5 5-4-4-3 3" })) },
    { name: 'Expenses', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" }), React.createElement('rect', { x: "8", y: "2", width: "8", height: "4", rx: "1" })) },
    { name: 'Vendors', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }), React.createElement('circle', { cx: "9", cy: "7", r: "4" }), React.createElement('path', { d: "M22 21v-2a4 4 0 0 0-3-3.87" }), React.createElement('path', { d: "M16 3.13a4 4 0 0 1 0 7.75" })) },
    { name: 'Workers', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" }), React.createElement('circle', { cx: "9", cy: "7", r: "4" }), React.createElement('path', { d: "M23 21v-2a4 4 0 0 0-3-3.87" }), React.createElement('path', { d: "M16 3.13a4 4 0 0 1 0 7.75" })) },
    { name: 'Attendance', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('rect', { x: "3", y: "4", width: "18", height: "18", rx: "2", ry: "2" }), React.createElement('line', { x1: "16", y1: "2", x2: "16", y2: "6" }), React.createElement('line', { x1: "8", y1: "2", x2: "8", y2: "6" }), React.createElement('line', { x1: "3", y1: "10", x2: "21", y2: "10" }), React.createElement('path', { d: "m9 16 2 2 4-4" })) },
    { name: 'Settings', icon: (props) => React.createElement('svg', { ...props, xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement('path', { d: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" }), React.createElement('circle', { cx: "12", cy: "12", r: "3" })) }
];

