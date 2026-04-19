
import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, PlantLog, Plant } from '../types';
import { formatCurrency, formatNumber, getYesterdayDateString } from '../utils/formatters';
import { ManagePlantModal } from './ManagePlantModal';

interface PlantLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    logToEdit?: PlantLog | null;
}

export const PlantLogModal: React.FC<PlantLogModalProps> = ({ isOpen, onClose, appState, project, logToEdit }) => {
    const isEditMode = !!logToEdit;
    const { state, addPlantLog, updatePlantLog } = appState;

    const [date, setDate] = useState('');
    const [plantId, setPlantId] = useState('');
    const [startReading, setStartReading] = useState('');
    const [endReading, setEndReading] = useState('');
    const [notes, setNotes] = useState('');

    const [isSaving, setIsSaving] = useState(false);
    const [isManagePlantOpen, setIsManagePlantOpen] = useState(false);

    const selectedPlant = useMemo(() => state.plant.find(p => p.id === plantId), [plantId, state.plant]);
    
    useEffect(() => {
        if (isOpen) {
            if (logToEdit) {
                setDate(logToEdit.date);
                setPlantId(logToEdit.plant_id);
                setStartReading(String(logToEdit.start_reading));
                setEndReading(String(logToEdit.end_reading));
                setNotes(logToEdit.notes || '');
            } else {
                setDate(getYesterdayDateString());
                setPlantId('');
                setStartReading('');
                setEndReading('');
                setNotes('');
            }
        }
    }, [logToEdit, isOpen]);
    
    // Auto-fill start reading if possible
    useEffect(() => {
        if (plantId && !isEditMode) {
            const lastLog = state.plant_logs
                .filter(l => l.plant_id === plantId)
                .sort((a, b) => b.end_reading - a.end_reading)[0];
            
            if (lastLog) {
                setStartReading(String(lastLog.end_reading));
            } else {
                setStartReading('');
            }
        }
    }, [plantId, isEditMode, state.plant_logs]);

    const { totalHours, totalCost } = useMemo(() => {
        const start = parseFloat(startReading) || 0;
        const end = parseFloat(endReading) || 0;
        const hours = end > start ? end - start : 0;
        const cost = hours * (selectedPlant?.cost_per_hour || 0);
        return { totalHours: hours, totalCost: cost };
    }, [startReading, endReading, selectedPlant]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        
        const logData = {
            project_id: project.id,
            date: date,
            plant_id: plantId,
            start_reading: parseFloat(startReading) || 0,
            end_reading: parseFloat(endReading) || 0,
            cost_per_hour: selectedPlant?.cost_per_hour || 0,
            notes,
        };
        
        setTimeout(() => {
            if (isEditMode) {
                updatePlantLog({ ...logToEdit, ...logData });
            } else {
                addPlantLog(logData);
            }
            setIsSaving(false);
            onClose();
        }, 500);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title={isEditMode ? 'Edit Equipment Log' : 'New Equipment Log'}
                fullScreen
                footer={
                    <>
                        <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                        <button type="submit" form="plant-log-form" disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity min-w-[120px]">
                            {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Add Log'}
                        </button>
                    </>
                }
            >
                <form id="plant-log-form" onSubmit={handleSubmit} className="space-y-3 max-w-[1000px] mx-auto pt-2">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Date</label>
                            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} required />
                        </div>
                         <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 uppercase tracking-wider">Equipment</label>
                                <button type="button" onClick={() => setIsManagePlantOpen(true)} className="text-[10px] text-gov-orange font-bold hover:underline uppercase">Manage</button>
                            </div>
                            <select value={plantId} onChange={e => setPlantId(e.target.value)} className={inputClasses} required>
                                <option value="">-- Select Equipment --</option>
                                {state.plant.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                         <div>
                            <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Start Reading (hrs)</label>
                            <input type="number" step="0.1" value={startReading} onChange={e => setStartReading(e.target.value)} className={inputClasses} />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">End Reading (hrs)</label>
                            <input type="number" step="0.1" value={endReading} onChange={e => setEndReading(e.target.value)} className={inputClasses} />
                        </div>
                    </div>
                     <div className="p-3 bg-gray-100 dark:bg-gray-900 rounded-xl mt-2 space-y-1">
                        <div className="flex justify-between items-center text-sm font-semibold">
                            <span>Total Hours:</span>
                            <span className="font-mono">{formatNumber(totalHours, 1)} hrs</span>
                        </div>
                        <div className="flex justify-between items-center text-lg font-bold">
                            <span>Total Cost:</span>
                            <span className="font-mono text-gov-orange">{formatCurrency(totalCost)}</span>
                        </div>
                    </div>
                     <div>
                        <label className="block text-[10px] font-bold text-gov-grey dark:text-gray-400 mb-1 uppercase tracking-wider">Notes</label>
                        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} />
                    </div>
                </form>
            </Modal>
            {isManagePlantOpen && (
                <ManagePlantModal
                    isOpen={isManagePlantOpen}
                    onClose={() => setIsManagePlantOpen(false)}
                    appState={appState}
                />
            )}
        </>
    );
};
