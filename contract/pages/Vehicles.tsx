
import React, { useState, useMemo } from 'react';
import { GovAppStateHook, VehicleMaster, VehicleOwner } from '../types';
import { Card } from '../../components/Card';
import { formatCurrency } from '../../utils/formatters';
import { ActionsMenu } from '../../components/ActionsMenu';
import { VehicleMasterModal } from '../components/VehicleMasterModal';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface VehiclesProps {
    appState: GovAppStateHook;
}

export const Vehicles: React.FC<VehiclesProps> = ({ appState }) => {
    const { state, deleteVehicleMaster } = appState;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<VehicleMaster | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    
    const sortedVehicles = useMemo(() => {
        return [...state.vehicle_master].sort((a,b) => (a.name || '').localeCompare(b.name || ''));
    }, [state.vehicle_master]);

    const handleAddNew = () => {
        setEditingVehicle(null);
        setIsModalOpen(true);
    };
    
    const handleEdit = (vehicle: VehicleMaster) => {
        setEditingVehicle(vehicle);
        setIsModalOpen(true);
        setActiveMenuId(null);
    };

    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md";

    return (
        <div className="space-y-6">
            <Card title={`All Vehicles (${sortedVehicles.length})`} contentClassName="p-0">
                 <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        {/* Filters can go here */}
                    </div>
                    <button onClick={handleAddNew} className={primaryButtonClasses}>+ Add Vehicle</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50">
                            <tr>
                                <th className="p-4">Name</th><th className="p-4">Reg. Number</th>
                                <th className="p-4">Owner</th><th className="p-4 text-right">Default Cost/hr (₹)</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {sortedVehicles.map(v => {
                                const menuItems = [
                                    { label: 'Edit', icon: <EditIcon />, action: () => handleEdit(v) },
                                    { type: 'divider' as const },
                                    { label: 'Delete', icon: <TrashIcon />, action: () => deleteVehicleMaster([v.id]), className: 'text-gov-danger' },
                                ];
                                return (
                                <tr key={v.id} className="hover:bg-gov-orange/5 dark:hover:bg-gray-800/30">
                                    <td className="p-4 font-medium">{v.name}</td>
                                    <td className="p-4 font-mono text-gov-grey dark:text-gray-400">{v.reg_number}</td>
                                    <td className="p-4">{v.owner_type}</td>
                                    <td className="p-4 text-right font-mono">{formatCurrency(v.default_cost_per_hour)}</td>
                                    <td className="p-4 text-center"><ActionsMenu items={menuItems} isOpen={activeMenuId === v.id} onToggle={() => setActiveMenuId(activeMenuId === v.id ? null : v.id)} onClose={() => setActiveMenuId(null)} /></td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </Card>
            {isModalOpen && (
                <VehicleMasterModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    appState={appState}
                    vehicleToEdit={editingVehicle}
                />
            )}
        </div>
    );
};
