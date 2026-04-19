
import { Sale } from '../types';

export const generateNextBillNumber = (sales: Sale[]): string => {
  const currentYear = new Date().getFullYear();
  const prefix = `FA-${currentYear}`;

  const salesThisYear = sales.filter(s => s.billNo && s.billNo.startsWith(prefix));

  const existingNumbers = salesThisYear
    .map(s => parseInt(s.billNo.split('-')[2], 10))
    .filter(n => !isNaN(n));

  const nextNumber = (Math.max(0, ...existingNumbers) + 1);
  return `${prefix}-${String(nextNumber).padStart(4, '0')}`;
};

export const isDuplicateBillNumber = (sales: Sale[], billNo: string, currentSaleId?: string): boolean => {
  if (!billNo) return false;
  const trimmedBillNo = billNo.trim().toLowerCase();
  return sales.some(
    (s) => s.id !== currentSaleId && s.billNo.trim().toLowerCase() === trimmedBillNo
  );
};