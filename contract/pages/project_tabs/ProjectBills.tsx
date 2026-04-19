import React, { useState, useMemo } from 'react';
import { Project, GovAppStateHook, Bill, BillStatus } from '../../types';
import { Card } from '../../../components/Card';
import { formatDate, formatCurrency, formatNumber } from '../../../utils/formatters';
import { ActionsMenu } from '../../../components/ActionsMenu';
import { Checkbox } from '../../../components/Checkbox';
import { BulkActionsToolbar } from '../../../components/BulkActionsToolbar';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { useCountUp } from '../../../hooks/useCountUp';
import { ExportButton, ExportColumn } from '../../components/ExportButton';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const PaymentIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;

interface ProjectBillsProps {
    project: Project;
    appState: GovAppStateHook;
    onAddBill: () => void;
    onEditBill: (bill: Bill) => void;
    onAddPayment: (bill: Bill) => void;
    filters: { searchTerm: string; dateFilter: { start: string, end: string }; billType: 'All' | string; statusFilter: BillStatus | 'All' };
    sort: { key: string; order: 'asc' | 'desc' };
    onFilterChange: (filters: ProjectBillsProps['filters']) => void;
    onSortChange: (sort: ProjectBillsProps['sort']) => void;
}

const SummaryCard: React.FC<{ title: string; value: number; isCurrency: boolean; }> = ({ title, value, isCurrency }) => {
    const animatedValue = useCountUp(value, 1000);
    return (
        <div className="p-4 sm:p-5 bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden flex-1">
            <h3 className="text-xs sm:text-sm text-gov-grey dark:text-gray-400 truncate">{title}</h3>
            <p className="text-lg sm:text-2xl font-bold font-mono mt-1 truncate">{isCurrency ? formatCurrency(animatedValue) : formatNumber(animatedValue, 0)}</p>
        </div>
    );
};

const StatusPill: React.FC<{ status: BillStatus }> = ({ status }) => {
    const colorMap: Record<BillStatus, string> = {
        [BillStatus.PAID]: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
        [BillStatus.APPROVED]: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300',
        [BillStatus.PARTLY_PAID]: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
        [BillStatus.SUBMITTED]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
        [BillStatus.PENDING]: 'bg-gray-200 text-gray-800 dark:bg-gray-700/50 dark:text-gray-300',
    };
    return <span className={`px-2 py-1 text-[10px] sm:text-xs font-bold rounded-full uppercase tracking-wide ${colorMap[status]}`}>{status}</span>;
};


export const ProjectBills: React.FC<ProjectBillsProps> = ({ project, appState, onAddBill, onEditBill, onAddPayment, filters, sort, onFilterChange, onSortChange }) => {
    const { state, deleteBills } = appState;
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [isAllSelected, setIsAllSelected] = useState(false);
    
    const projectBills = useMemo(() => {
        return state.bills.filter(b => b.project_id === project.id);
    }, [state.bills, project.id]);
    
    const filteredBills = useMemo(() => {
        let items = projectBills.filter(b => {
            const searchMatch = !filters.searchTerm || b.bill_number.toLowerCase().includes(filters.searchTerm.toLowerCase());
            const statusMatch = filters.statusFilter === 'All' || b.payment_status === filters.statusFilter;
            return searchMatch && statusMatch;
        });

        return items.sort((a, b) => {
            let valA, valB;
            switch(sort.key) {
                case 'bill_number':
                    valA = a.bill_number || '';
                    valB = b.bill_number || '';
                    return sort.order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                case 'net_payable_amount':
                    valA = a.net_payable_amount;
                    valB = b.net_payable_amount;
                    break;
                case 'bill_date':
                default:
                    valA = new Date(a.bill_date).getTime();
                    valB = new Date(b.bill_date).getTime();
            }
            if (typeof valA === 'number' && typeof valB === 'number') {
                return sort.order === 'asc' ? valA - valB : valB - valA;
            }
            return 0;
        });
    }, [projectBills, filters, sort]);
    
    const summary = useMemo(() => {
        const totalBilled = projectBills.reduce((sum, b) => sum + b.bill_amount, 0);
        const totalReceived = projectBills.flatMap(b => b.payments || []).reduce((sum, p) => sum + p.amount, 0);
        return {
            billCount: projectBills.length,
            totalBilled,
            totalReceived,
            pendingAmount: totalBilled - totalReceived,
        };
    }, [projectBills]);

    const handleSort = (key: string) => {
        onSortChange({ key, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc' });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredBills.map(b => b.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    const handleSelectOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    const handleDeleteSelected = () => { deleteBills(selectedIds); setSelectedIds([]); setIsConfirmDeleteOpen(false); };
    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };
    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredBills.map(b => b.id));
        setIsAllSelected(true);
    };
    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };
    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteBills([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const exportColumns: ExportColumn<Bill>[] = [
        { header: 'Bill No.', accessor: b => b.bill_number },
        { header: 'Bill Date', accessor: b => formatDate(b.bill_date) },
        { header: 'Net Payable (₹)', accessor: b => b.net_payable_amount },
        { header: 'Amount Paid (₹)', accessor: b => (b.payments || []).reduce((s, p) => s + p.amount, 0) },
        { header: 'Status', accessor: b => b.payment_status },
    ];

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredBills.length;
    const isAllSelectedHeader = filteredBills.length > 0 && selectedIds.length === filteredBills.length;
    
    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md";
    const controlClasses = "text-sm font-medium bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition";
    
    const SortIndicator: React.FC<{ sortKey: string }> = ({ sortKey }) => {
        if (sort.key !== sortKey) return null;
        return <span>{sort.order === 'asc' ? '▲' : '▼'}</span>
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                <SummaryCard title="Raised" value={summary.billCount} isCurrency={false} />
                <SummaryCard title="Billed" value={summary.totalBilled} isCurrency={true} />
                <SummaryCard title="Received" value={summary.totalReceived} isCurrency={true} />
                <SummaryCard title="Pending" value={summary.pendingAmount} isCurrency={true} />
            </div>

            <Card title="Bills & Payments" contentClassName="p-0">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        <input type="search" placeholder="Bill No..." value={filters.searchTerm} onChange={e => onFilterChange({ ...filters, searchTerm: e.target.value })} className={`${controlClasses} flex-grow md:flex-none h-[44px]`} />
                        <select value={filters.statusFilter} onChange={e => onFilterChange({ ...filters, statusFilter: e.target.value as any })} className={`${controlClasses} flex-grow md:flex-none h-[44px]`}>
                            <option value="All">All Status</option>
                            {Object.values(BillStatus).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                     <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
                        <ExportButton allData={filteredBills} selectedIds={selectedIds} dataIdKey="id" columns={exportColumns} fileNamePrefix={`Bills_${project.name}`} reportTitle="Bill Summary" project={project} filters={{ Status: filters.statusFilter }} />
                        <button onClick={onAddBill} className={primaryButtonClasses + " h-[44px]"}>+ New Bill</button>
                    </div>
                </div>
                
                <BulkActionsToolbar
                    selectedCount={selectedIds.length}
                    totalCount={filteredBills.length}
                    onClearSelection={handleClearSelection}
                    onSelectAll={handleSelectAllAcrossPages}
                    isAllSelected={isAllSelected}
                >
                    <button
                        onClick={() => setIsConfirmDeleteOpen(true)}
                        className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all h-[44px]"
                    >
                        <TrashIcon /> <span className="hidden sm:inline">Delete</span>
                    </button>
                </BulkActionsToolbar>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50">
                            <tr>
                                <th className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isAllSelectedHeader} onChange={handleSelectAll} /></th>
                                <th className="p-4 cursor-pointer" onClick={() => handleSort('bill_number')}>Bill No. <SortIndicator sortKey="bill_number" /></th>
                                <th className="p-4 cursor-pointer" onClick={() => handleSort('bill_date')}>Date <SortIndicator sortKey="bill_date" /></th>
                                <th className="p-4 text-right cursor-pointer" onClick={() => handleSort('net_payable_amount')}>Amount (₹) <SortIndicator sortKey="net_payable_amount" /></th>
                                <th className="p-4">Status</th><th>Payment Date</th><th className="p-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredBills.map(bill => {
                                const menuItems = [
                                    { label: 'Edit', icon: <EditIcon />, action: () => onEditBill(bill) },
                                    { label: 'Add Payment', icon: <PaymentIcon />, action: () => onAddPayment(bill), disabled: bill.payment_status === BillStatus.PAID },
                                    { type: 'divider' as const },
                                    { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(bill.id), className: 'text-gov-danger' },
                                ];
                                const lastPayment = [...(bill.payments || [])].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
                                return (
                                <tr key={bill.id} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors ${selectedIds.includes(bill.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                    <td className="p-4"><Checkbox checked={selectedIds.includes(bill.id)} onChange={() => handleSelectOne(bill.id)} /></td>
                                    <td className="p-4 font-mono">{bill.bill_number}</td>
                                    <td className="p-4">{formatDate(bill.bill_date)}</td>
                                    <td className="p-4 text-right font-mono">{formatCurrency(bill.net_payable_amount)}</td>
                                    <td className="p-4 text-center"><StatusPill status={bill.payment_status} /></td>
                                    <td className="p-4">{lastPayment ? formatDate(lastPayment.date) : '-'}</td>
                                    <td className="p-4 text-center"><ActionsMenu items={menuItems} isOpen={activeMenuId === bill.id} onToggle={() => setActiveMenuId(activeMenuId === bill.id ? null : bill.id)} onClose={() => setActiveMenuId(null)} /></td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden flex-1 overflow-y-auto p-4 space-y-4">
                    {filteredBills.map(bill => {
                        const isSelected = selectedIds.includes(bill.id);
                        const lastPayment = [...(bill.payments || [])].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
                        return (
                            <div 
                                key={bill.id} 
                                onClick={() => handleSelectOne(bill.id)}
                                className={`p-4 rounded-2xl border transition-all ${isSelected ? 'border-gov-orange bg-gov-orange/5 ring-1 ring-gov-orange' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-card'}`}
                            >
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3">
                                        <div onClick={(e) => e.stopPropagation()}>
                                            <Checkbox checked={isSelected} onChange={() => handleSelectOne(bill.id)} />
                                        </div>
                                        <span className="text-xs font-black font-mono text-gov-orange">{bill.bill_number}</span>
                                    </div>
                                    <StatusPill status={bill.payment_status} />
                                </div>
                                
                                <div className="flex justify-between items-center mb-4">
                                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">{formatDate(bill.bill_date)}</p>
                                    <p className="text-xs text-gray-500">Paid: {lastPayment ? formatDate(lastPayment.date) : 'N/A'}</p>
                                </div>
                                
                                <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-800 pt-3">
                                    <div className="text-2xl font-black font-mono text-gov-black dark:text-white">
                                        {formatCurrency(bill.net_payable_amount)}
                                    </div>
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <ActionsMenu 
                                            items={[
                                                { label: 'Edit', icon: <EditIcon />, action: () => onEditBill(bill) },
                                                { label: 'Payment', icon: <PaymentIcon />, action: () => onAddPayment(bill), disabled: bill.payment_status === BillStatus.PAID },
                                                { label: 'Delete', icon: <TrashIcon />, action: () => handleDelete(bill.id), className: 'text-gov-danger' },
                                            ]} 
                                            isOpen={activeMenuId === bill.id} 
                                            onToggle={() => setActiveMenuId(activeMenuId === bill.id ? null : bill.id)} 
                                            onClose={() => setActiveMenuId(null)} 
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {filteredBills.length === 0 && <p className="text-center py-8 text-gov-grey">No bills found.</p>}
            </Card>

            {isConfirmDeleteOpen && <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete"><p>Delete {selectedIds.length} bill(s)?</p></ConfirmationModal>}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this bill and all its associated payments?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};