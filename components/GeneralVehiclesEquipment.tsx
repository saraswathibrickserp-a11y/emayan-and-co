import React, { useState, useMemo } from 'react';
import { AggregatedVehicle, AggregatedEquipment, BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralVehiclesEquipmentProps {
    vehicles: AggregatedVehicle[];
    equipment: AggregatedEquipment[];
}

const businessColors: Record<BusinessType, string> = {
    flyash: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    paver: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    contract: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
};

export const GeneralVehiclesEquipment: React.FC<GeneralVehiclesEquipmentProps> = ({ vehicles, equipment }) => {
    const [activeSection, setActiveSection] = useState<'vehicles' | 'equipment'>('vehicles');
    const [filterBusiness, setFilterBusiness] = useState<BusinessType | 'all'>('all');

    const filteredVehicles = useMemo(() => {
        return filterBusiness === 'all' ? vehicles : vehicles.filter(v => v.business === filterBusiness);
    }, [vehicles, filterBusiness]);

    const filteredEquipment = useMemo(() => {
        return filterBusiness === 'all' ? equipment : equipment.filter(e => e.business === filterBusiness);
    }, [equipment, filterBusiness]);

    return (
        <div className="space-y-4">
            {/* Section Tabs */}
            <div className="flex gap-2">
                <button
                    onClick={() => setActiveSection('vehicles')}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                        activeSection === 'vehicles'
                            ? 'bg-primary dark:bg-dark-primary text-white'
                            : 'bg-gray-100 dark:bg-dark-card text-text-secondary dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-white/10'
                    }`}
                >
                    Vehicles ({vehicles.length})
                </button>
                <button
                    onClick={() => setActiveSection('equipment')}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                        activeSection === 'equipment'
                            ? 'bg-primary dark:bg-dark-primary text-white'
                            : 'bg-gray-100 dark:bg-dark-card text-text-secondary dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-white/10'
                    }`}
                >
                    Plant & Equipment ({equipment.length})
                </button>
            </div>

            {/* Filter */}
            <select
                value={filterBusiness}
                onChange={(e) => setFilterBusiness(e.target.value as BusinessType | 'all')}
                className="px-3 py-2 text-sm bg-input-bg dark:bg-dark-input-bg border border-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
            >
                <option value="all">All Businesses</option>
                <option value="flyash">FlyAsh</option>
                <option value="paver">Paver</option>
                <option value="contract">Contract</option>
            </select>

            {/* Vehicles Section */}
            {activeSection === 'vehicles' && (
                <>
                    {filteredVehicles.length === 0 ? (
                        <Card title="Vehicles">
                            <p className="text-text-secondary dark:text-dark-text-secondary text-center py-6 text-sm">
                                No vehicles found
                            </p>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {filteredVehicles.map((vehicle) => {
                                const v = vehicle.data;
                                const name = v.vehicleNumber || v.vehicle_number || v.name || v.reg_number || 'Unknown';
                                const type = v.vehicleType || v.vehicle_type || v.type || '';
                                const owner = v.ownerName || v.owner_name || v.owner_type || '';
                                return (
                                    <Card key={vehicle.id} title={name}>
                                        <div className="space-y-2 text-sm">
                                            <span className={`inline-block text-xs px-2 py-1 rounded-full font-medium ${businessColors[vehicle.business]}`}>
                                                {vehicle.business.toUpperCase()}
                                            </span>
                                            {type && <p className="text-text-secondary dark:text-dark-text-secondary">Type: {type}</p>}
                                            {owner && <p className="text-text-secondary dark:text-dark-text-secondary">Owner: {owner}</p>}
                                        </div>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {/* Equipment Section */}
            {activeSection === 'equipment' && (
                <>
                    {filteredEquipment.length === 0 ? (
                        <Card title="Plant & Equipment">
                            <p className="text-text-secondary dark:text-dark-text-secondary text-center py-6 text-sm">
                                No equipment found
                            </p>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {filteredEquipment.map((eq) => (
                                <Card key={eq.id} title={eq.name}>
                                    <div className="space-y-2 text-sm">
                                        <span className={`inline-block text-xs px-2 py-1 rounded-full font-medium ${businessColors[eq.business]}`}>
                                            {eq.business.toUpperCase()}
                                        </span>
                                        {eq.type && <p className="text-text-secondary dark:text-dark-text-secondary">Type: {eq.type}</p>}
                                        {eq.owner && <p className="text-text-secondary dark:text-dark-text-secondary">Owner: {eq.owner}</p>}
                                        {eq.costPerHour ? (
                                            <p className="text-text-secondary dark:text-dark-text-secondary">
                                                Rate: ₹{eq.costPerHour}/hr
                                            </p>
                                        ) : null}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
