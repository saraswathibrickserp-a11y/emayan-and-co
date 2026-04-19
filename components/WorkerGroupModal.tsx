
import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { AppStateHook, WorkerGroup, SalaryMode, Worker } from '../types';
import { toast } from '../utils/toast';
import { motion } from 'framer-motion';
import { Checkbox } from './Checkbox';

interface WorkerGroupModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    groupToEdit?: WorkerGroup | null;
}

export const WorkerGroupModal: React.FC<WorkerGroupModalProps> = ({ isOpen, onClose, appState, groupToEdit }) => {
    const { addWorkerGroup, updateWorkerGroup, assignWorkersToGroup, state } = appState;
    
    // Guard against null state
    if (!state) {
        return null;
    }
    
    const isEditMode = !!groupToEdit;

    const [formState, setFormState] = useState({
        groupName: '',
    });

    const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (groupToEdit) {
            setFormState({
                groupName: groupToEdit.groupName,
            });
            
            // Set initially selected workers (those currently in the group)
            const currentMembers = state.workers
                .filter(w => w.groupId === groupToEdit.id)
                .map(w => w.id);
            setSelectedWorkerIds(currentMembers);
        } else {
            setFormState({
                groupName: '',
            });
            setSelectedWorkerIds([]);
        }
        setSearchTerm('');
    }, [groupToEdit, isOpen, state.workers]);

    const filteredWorkers = useMemo(() => {
        return state.workers.filter(w => 
            w.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            (w.designation && w.designation.toLowerCase().includes(searchTerm.toLowerCase()))
        ).sort((a, b) => a.name.localeCompare(b.name));
    }, [state.workers, searchTerm]);

    const handleFieldChange = (name: string, value: string) => {
        setFormState(prev => {
            const next = { ...prev };
            (next as any)[name] = value;
            return next;
        });
    };

    const toggleWorker = (id: string) => {
        setSelectedWorkerIds(prev => 
            prev.includes(id) ? prev.filter(wid => wid !== id) : [...prev, id]
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!formState.groupName.trim()) {
            toast('Group Name is required.', 'warning');
            return;
        }

        setIsSaving(true);
        
        // Defaults for required group fields since they are handled at individual worker level now
        const payload = {
            groupName: formState.groupName,
            salaryMode: 'REGULAR' as SalaryMode,
            dailyWage: 0,
            pieceRate: 0,
            pieceUnit: null,
        };

        try {
            if (isEditMode && groupToEdit) {
                await updateWorkerGroup({
                    id: groupToEdit.id,
                    createdAt: groupToEdit.createdAt,
                    groupName: payload.groupName,
                    salaryMode: groupToEdit.salaryMode || payload.salaryMode, // Preserve or default
                    dailyWage: groupToEdit.dailyWage || 0,
                    pieceRate: groupToEdit.pieceRate || 0,
                    pieceUnit: groupToEdit.pieceUnit || '',
                });
                
                // Update membership
                await assignWorkersToGroup(groupToEdit.id, selectedWorkerIds);
            } else {
                await addWorkerGroup({
                    groupName: payload.groupName,
                    salaryMode: payload.salaryMode,
                    dailyWage: payload.dailyWage,
                    pieceRate: payload.pieceRate,
                    pieceUnit: payload.pieceUnit || '',
                });
            }
            onClose();
        } finally {
            setIsSaving(false);
        }
    };

    const inputClasses = "block w-full px-3 py-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text-primary focus:ring-2 focus:ring-primary/50 outline-none transition-all text-sm";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Manage Organization Group' : 'Create Worker Group'}
            size="4xl"
            footer={
                <>
                    <button onClick={onClose} className="px-6 py-2 border border-border dark:border-dark-border rounded-lg font-medium text-text-secondary hover:bg-gray-50 dark:hover:bg-dark-border transition-colors">Cancel</button>
                    <button onClick={handleSubmit} disabled={isSaving} className="bg-primary text-white font-bold py-2 px-8 rounded-lg hover:bg-primary-hover shadow-md disabled:opacity-50 flex items-center gap-2">
                        {isSaving && <Spinner className="w-4 h-4" />}
                        {isEditMode ? 'Update Group' : 'Create Group'}
                    </button>
                </>
            }
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Side: Group Config */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <h3 className="text-xs font-black text-primary uppercase tracking-[0.2em] mb-4">Group Info</h3>
                    <div>
                        <label className="block text-xs font-bold text-text-secondary uppercase tracking-widest mb-1.5 ml-1">Group Name</label>
                        <input 
                            type="text" 
                            value={formState.groupName} 
                            onChange={(e) => handleFieldChange('groupName', e.target.value)} 
                            className={inputClasses} 
                            placeholder="e.g. Moulders, Drivers, Sorters" 
                        />
                    </div>

                    <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl mt-8">
                        <p className="text-sm text-primary dark:text-dark-primary font-medium">Organizational Grouping Only</p>
                        <p className="text-[10px] text-text-secondary dark:text-dark-text-secondary mt-1 uppercase tracking-wider font-bold leading-relaxed">
                            Wages and Salary modes are now managed individually for each worker in the <strong>Workers Master</strong> list.
                        </p>
                    </div>
                </form>

                {/* Right Side: Member Assignment */}
                <div className="flex flex-col h-full border-l border-border dark:border-dark-border pl-8">
                    <h3 className="text-xs font-black text-primary uppercase tracking-[0.2em] mb-4 flex justify-between items-center">
                        Assign Members
                        <span className="text-[10px] bg-primary/10 px-2 py-0.5 rounded-full lowercase tracking-normal font-bold">
                            {selectedWorkerIds.length} assigned
                        </span>
                    </h3>
                    
                    {!isEditMode ? (
                        <div className="flex-1 flex items-center justify-center text-center p-8 bg-gray-50 dark:bg-dark-content-area rounded-xl italic text-text-secondary text-sm">
                            Add members by editing the group after creation.
                        </div>
                    ) : (
                        <div className="flex flex-col flex-1 gap-3 overflow-hidden">
                            <input 
                                type="search" 
                                placeholder="Search workers to assign..." 
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className={inputClasses}
                            />
                            
                            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-1 border rounded-xl p-2 bg-gray-50/50 dark:bg-dark-content-area/50">
                                {filteredWorkers.map(w => {
                                    const isCurrentGroupMember = w.groupId === groupToEdit.id;
                                    const isInOtherGroup = w.groupId && w.groupId !== groupToEdit.id;
                                    const otherGroup = state.workerGroups.find(g => g.id === w.groupId);
                                    
                                    return (
                                        <div 
                                            key={w.id} 
                                            className={`flex items-center gap-3 p-2 rounded-lg transition-colors cursor-pointer hover:bg-white dark:hover:bg-dark-card border border-transparent hover:border-border dark:hover:border-dark-border`}
                                            onClick={() => toggleWorker(w.id)}
                                        >
                                            <Checkbox checked={selectedWorkerIds.includes(w.id)} readOnly />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-text-primary dark:text-dark-text-primary truncate">{w.name}</p>
                                                {isInOtherGroup ? (
                                                    <p className="text-[9px] text-warning uppercase font-black">Member of: {otherGroup?.groupName}</p>
                                                ) : isCurrentGroupMember ? (
                                                    <p className="text-[9px] text-positive uppercase font-black">Currently in this group</p>
                                                ) : (
                                                    <p className="text-[9px] text-text-secondary uppercase font-bold">{w.designation || 'Unassigned'}</p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};
