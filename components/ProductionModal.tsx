import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AppStateHook, MaterialLedgers, ProductionRun, Recipe, Material, Worker, WorkerGroup, AssignedWorker } from '../types';
import { toast } from '../utils/toast';
import { getTodayDateString, formatNumber, formatDate } from '../utils/formatters';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { InfoCard } from './InfoCard';
import { Checkbox } from './Checkbox';
import { useDebounce } from '../hooks/useDebounce';

const CheckIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-positive dark:text-dark-positive" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
const XIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-negative dark:text-dark-negative" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>;
const UserCheckIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-4"/><path d="m19 8-3 3"/></svg>;
const UserXIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="11" x2="22" y2="6"/><line x1="17" y1="6" x2="22" y2="11"/></svg>;
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

interface ProductionModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: AppStateHook;
    runToEdit?: ProductionRun | null;
    materialLedgers: MaterialLedgers;
    initialDate?: string;
}

const Stat: React.FC<{ label: string, value: string | React.ReactNode, className?: string }> = ({ label, value, className }) => (
    <div className={`text-sm ${className} flex justify-between items-center py-1.5 border-b border-border/30 dark:border-dark-border/30 last:border-0`}>
        <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted dark:text-dark-text-secondary">{label}</span>
        <span className="font-bold font-mono text-text-primary dark:text-dark-text-primary">{value}</span>
    </div>
);

export const ProductionModal: React.FC<ProductionModalProps> = ({ isOpen, onClose, appState, runToEdit, materialLedgers, initialDate }) => {
    const { state, addProductionRun, updateProductionRun } = appState;
    const isEditMode = !!runToEdit;

    const [bricksProduced, setBricksProduced] = useState('');
    const [date, setDate] = useState('');
    const [localRecipe, setLocalRecipe] = useState<Recipe>(state.recipe);
    const [isSaving, setIsSaving] = useState(false);
    
    const [assignedWorkers, setAssignedWorkers] = useState<AssignedWorker[]>([]);
    const [workerSearchTerm, setWorkerSearchTerm] = useState('');
    const debouncedWorkerSearchTerm = useDebounce(workerSearchTerm, 200);

    const workerDetailsMap = useMemo(() => {
        const map = new Map<string, { worker: Worker, group: WorkerGroup }>();
        state.workers.forEach(worker => {
            const group = state.workerGroups.find(g => g.id === worker.groupId);
            if (group) map.set(worker.id, { worker, group });
        });
        return map;
    }, [state.workers, state.workerGroups]);

    const filteredAvailableWorkers = useMemo(() => {
        return state.workers.filter(w => 
            w.name.toLowerCase().includes(debouncedWorkerSearchTerm.toLowerCase()) || 
            (workerDetailsMap.get(w.id)?.group.groupName.toLowerCase().includes(debouncedWorkerSearchTerm.toLowerCase()))
        ).sort((a,b) => a.name.localeCompare(b.name));
    }, [state.workers, debouncedWorkerSearchTerm, workerDetailsMap]);

    const sortedWorkerGroups = useMemo(() => {
        return [...state.workerGroups].sort((a, b) => a.groupName.localeCompare(b.groupName));
    }, [state.workerGroups]);

    useEffect(() => {
        if (runToEdit) {
            setBricksProduced(String(runToEdit.bricksProduced));
            setDate(runToEdit.date);
            setLocalRecipe(runToEdit.recipeUsed || state.recipe);
            setAssignedWorkers(runToEdit.assignedWorkers || []);
        } else {
            setBricksProduced('');
            setDate(initialDate || '');
            setLocalRecipe(state.recipe);
            setAssignedWorkers([]);
        }
    }, [runToEdit, isOpen, state.recipe, initialDate]);

    const consumptionPreview = useMemo(() => {
        const bricks = parseInt(bricksProduced) || 0;
        if (bricks === 0) return null;

        return state.materials.map(material => {
            const required = (localRecipe[material] || 0) * bricks;
            const available = materialLedgers[material]?.totalQuantity || 0;
            const hasEnough = available >= required;
            return { material, required, available, hasEnough };
        });
    }, [bricksProduced, localRecipe, materialLedgers, state.materials]);

    const isStockSufficient = useMemo(() => {
        return consumptionPreview ? consumptionPreview.every(item => item.hasEnough) : true;
    }, [consumptionPreview]);

    const productivityInsights = useMemo(() => {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const recentRuns = state.productionRuns.filter(run => new Date(run.date) >= sevenDaysAgo);
        if (recentRuns.length === 0) {
            return { avg: 0, comparison: 0 };
        }
        const totalRecentProduction = recentRuns.reduce((sum, run) => sum + run.bricksProduced, 0);
        const productionDays = new Set(recentRuns.map(r => r.date)).size;
        const avg = productionDays > 0 ? totalRecentProduction / productionDays : 0;
        
        const currentProduction = parseInt(bricksProduced) || 0;
        const comparison = avg > 0 ? ((currentProduction - avg) / avg) * 100 : 0;
        
        return { avg, comparison };
    }, [state.productionRuns, bricksProduced]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const bricks = parseInt(bricksProduced) || 0;
        const finalDate = date || getTodayDateString();

        if (bricks <= 0) {
            toast('Please enter a valid number of bricks produced.', 'warning');
            return;
        }

        if (assignedWorkers.length === 0) {
            toast('Please assign at least one worker to this production run.', 'warning');
            return;
        }

        setIsSaving(true);
        
        const productionPayload = { 
            date: finalDate, 
            bricksProduced: bricks, 
            recipeUsed: localRecipe,
            assignedWorkers
        };

        try {
            if (isEditMode && runToEdit) {
                await updateProductionRun({ id: runToEdit.id, ...productionPayload }, materialLedgers, assignedWorkers);
            } else {
                await addProductionRun(productionPayload, materialLedgers);
            }
            onClose();
        } catch (error: any) {
            toast(error.message || 'Failed to save production run.', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRecipeChange = (material: Material, value: string) => {
        const parsedValue = parseFloat(value);
        if (!isNaN(parsedValue)) {
            setLocalRecipe(prev => ({ ...prev, [material]: parsedValue }));
        }
    };

    const handleGroupSelect = useCallback((groupId: string) => {
        if (!groupId) {
            setAssignedWorkers([]);
            return;
        }
        const groupWorkers = state.workers.filter(w => w.groupId === groupId);
        const newAssigned: AssignedWorker[] = groupWorkers.map(w => {
            const group = state.workerGroups.find(g => g.id === w.groupId);
            return {
                worker_id: w.id,
                worker_name: w.name,
                group_id: w.groupId,
                group_name: group?.groupName || 'Unknown Group'
            };
        });
        setAssignedWorkers(newAssigned);
    }, [state.workers, state.workerGroups]);

    const toggleWorkerAssignment = useCallback((worker: Worker) => {
        setAssignedWorkers(prev => {
            const isAssigned = prev.some(aw => aw.worker_id === worker.id);
            if (isAssigned) {
                return prev.filter(aw => aw.worker_id !== worker.id);
            } else {
                const group = state.workerGroups.find(g => g.id === worker.groupId);
                return [...prev, {
                    worker_id: worker.id,
                    worker_name: worker.name,
                    group_id: worker.groupId,
                    group_name: group?.groupName || 'Unknown Group'
                }];
            }
        });
    }, [state.workerGroups]);

    const removeAssignedWorker = useCallback((workerId: string) => {
        setAssignedWorkers(prev => prev.filter(aw => aw.worker_id !== workerId));
    }, []);

    const clearAllAssignedWorkers = useCallback(() => {
        setAssignedWorkers([]);
    }, []);


    const inputClasses = "block w-full px-4 py-3 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-xl text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 dark:focus:ring-dark-primary/50 transition-all text-sm font-bold";
    const primaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-primary text-white font-bold uppercase tracking-widest py-3 px-8 rounded-xl hover:bg-primary-hover shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-xs";
    const secondaryButtonClasses = "w-full sm:w-auto flex justify-center items-center bg-white dark:bg-dark-card border border-border dark:border-dark-border text-text-primary dark:text-dark-text-primary font-bold uppercase tracking-widest px-8 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-dark-card/80 transition-all text-xs";
    
    const icon = <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a2 2 0 0 0 2-2V7l8-4-8-4-8 4v13a2 2 0 0 0 2 2z"></path><path d="M12 18h-2v-6h2v6z"></path><path d="M17 18h-2v-2h2v2z"></path></svg>;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Production Run' : 'Add Production Run'}
            icon={icon}
             footer={
                <>
                    <button type="button" onClick={onClose} className={secondaryButtonClasses} title="Close this dialog">Cancel</button>
                    <button type="submit" form="production-form" className={primaryButtonClasses} disabled={isSaving} title={isEditMode ? 'Commit your changes' : 'Save this production run'}>
                        {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Save Production'}
                    </button>
                </>
            }
        >
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-x-8 gap-y-6">
                <div className="lg:col-span-3 space-y-6">
                    <form id="production-form" onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Date</label>
                            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClasses} />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Bricks Produced</label>
                            <input type="number" value={bricksProduced} onChange={(e) => setBricksProduced(e.target.value)} placeholder="e.g., 5000" className={`${inputClasses} font-mono text-lg`} />
                        </div>

                        <details className="border border-border dark:border-dark-border rounded-xl bg-white dark:bg-transparent overflow-hidden">
                            <summary className="p-4 font-bold cursor-pointer list-none flex justify-between items-center text-sm text-text-primary dark:text-dark-text-primary hover:bg-gray-50 dark:hover:bg-dark-row-alt/30 transition-colors">
                                Recipe for This Batch (Override)
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-50"><polyline points="6 9 12 15 18 9"></polyline></svg>
                            </summary>
                            <div className="p-4 border-t border-border dark:border-dark-border grid grid-cols-2 gap-4 bg-gray-50/50 dark:bg-dark-content-area/20">
                                {state.materials.map(material => (
                                    <div key={material}>
                                        <label htmlFor={`recipe-${material}`} className="block text-[10px] font-bold uppercase tracking-widest text-text-secondary dark:text-dark-text-secondary mb-1.5">{material} (KG)</label>
                                        <input
                                            id={`recipe-${material}`}
                                            type="number"
                                            step="0.01"
                                            value={localRecipe[material]}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                setLocalRecipe(p => ({ ...p, [material]: isNaN(val) ? 0 : val }));
                                            }} 
                                            className="w-full p-2.5 text-sm bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary/50 outline-none transition-all"
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="p-3 text-[10px] font-bold uppercase tracking-tighter text-center text-text-muted dark:text-dark-text-secondary bg-gray-100 dark:bg-dark-content-area/50 border-t border-border dark:border-dark-border">
                                This recipe only applies to this entry. Global settings are not affected.
                            </div>
                        </details>
                        
                        <InfoCard title="Productivity Insights" icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>}>
                            <div className="space-y-2">
                                <p className="text-xs font-bold text-text-primary dark:text-dark-text-primary flex justify-between">7-Day Avg: <span className="font-mono text-primary dark:text-dark-primary">{formatNumber(productivityInsights.avg, 0)} bricks</span></p>
                                {parseInt(bricksProduced) > 0 && (
                                    <p className={`text-xs font-bold flex justify-between ${productivityInsights.comparison >= 0 ? 'text-positive dark:text-dark-positive' : 'text-negative dark:text-dark-negative'}`}>
                                        Performance: <span className="font-mono">{productivityInsights.comparison >= 0 ? '+' : ''}{formatNumber(productivityInsights.comparison, 0)}%</span>
                                    </p>
                                )}
                            </div>
                        </InfoCard>
                    </form>
                    
                    <div className="mt-6 space-y-4">
                        <h3 className="text-xs font-bold text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                            Material Consumption Preview
                        </h3>
                        {consumptionPreview && !isStockSufficient && (
                            <InfoCard title="Warning" delay={0.1} className="bg-negative/5 dark:bg-dark-negative/10 border-negative/20 dark:border-dark-negative/20">
                                <p className="text-xs font-bold text-negative dark:text-dark-negative">Insufficient stock for one or more materials. Production will result in a negative balance.</p>
                            </InfoCard>
                        )}
                        {consumptionPreview ? (
                            <div className="overflow-hidden rounded-xl border border-border dark:border-dark-border bg-white dark:bg-dark-content-area shadow-sm">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-text-muted dark:text-dark-text-secondary text-[10px] font-bold uppercase tracking-widest bg-gray-50 dark:bg-dark-row-alt border-b border-border dark:border-dark-border">
                                        <tr>
                                            <th className="px-4 py-3">Material</th>
                                            <th className="px-4 py-3 text-right">Required (KG)</th>
                                            <th className="px-4 py-3 text-center">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border dark:divide-dark-border">
                                        {consumptionPreview.map(item => (
                                            <tr key={item.material} className={`${!item.hasEnough ? 'bg-negative/5 dark:bg-dark-negative/10' : 'hover:bg-gray-50 dark:hover:bg-dark-row-alt/20'} transition-colors`}>
                                                <td className="px-4 py-3 font-bold text-text-primary dark:text-dark-text-primary">{item.material}</td>
                                                <td className="px-4 py-3 text-right font-mono font-bold text-text-primary dark:text-dark-text-primary">{formatNumber(item.required)}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex justify-center">{item.hasEnough ? <CheckIcon /> : <XIcon />}</div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : <p className="text-text-muted dark:text-dark-text-secondary text-[10px] font-bold uppercase tracking-widest italic text-center py-4 bg-gray-50 dark:bg-dark-content-area/20 rounded-xl border border-dashed border-border dark:border-dark-border">Enter a number of bricks to see required materials.</p>}
                    </div>
                </div>

                <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-xs font-bold text-text-primary dark:text-dark-text-primary uppercase tracking-widest flex items-center justify-between">
                        <span>Worker Assignment</span>
                        <span className="text-[10px] uppercase font-black text-negative">Required *</span>
                    </h3>
                    
                    <div className="space-y-3">
                        <div>
                            <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Select Worker Group</label>
                            <select 
                                onChange={(e) => handleGroupSelect(e.target.value)}
                                className={inputClasses}
                            >
                                <option value="">-- Auto-Assign Group --</option>
                                {sortedWorkerGroups.map(group => (
                                    <option key={group.id} value={group.id}>
                                        {group.groupName} ({state.workers.filter(w => w.groupId === group.id).length} workers)
                                    </option>
                                ))}
                            </select>
                        </div>
                        
                        <div className="relative flex items-center">
                            <div className="flex-grow border-t border-border dark:border-dark-border"></div>
                            <span className="flex-shrink mx-4 text-xs text-text-secondary dark:text-dark-text-secondary">OR</span>
                            <div className="flex-grow border-t border-border dark:border-dark-border"></div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 ml-1">Individual Selection</label>
                            <input 
                                type="search" 
                                placeholder="Search worker or group..." 
                                value={workerSearchTerm} 
                                onChange={e => setWorkerSearchTerm(e.target.value)} 
                                className={`${inputClasses} mb-2`}
                            />
                            <div className="max-h-[200px] overflow-y-auto border border-border dark:border-dark-border rounded-xl bg-gray-50/30 dark:bg-dark-content-area custom-scrollbar">
                                {filteredAvailableWorkers.length === 0 ? (
                                    <p className="text-center text-[10px] font-bold uppercase text-text-muted dark:text-dark-text-secondary p-4 italic">No workers found.</p>
                                ) : (
                                    <ul className="divide-y divide-border/50 dark:divide-dark-border/50">
                                        {filteredAvailableWorkers.map(worker => (
                                            <li key={worker.id} className="flex items-center justify-between p-3 hover:bg-white dark:hover:bg-dark-row-alt/30 transition-colors">
                                                <label className="flex items-center gap-3 flex-1 cursor-pointer">
                                                    <Checkbox
                                                        checked={assignedWorkers.some(aw => aw.worker_id === worker.id)}
                                                        onChange={() => toggleWorkerAssignment(worker)}
                                                    />
                                                    <div className="text-xs font-bold text-text-primary dark:text-dark-text-primary">
                                                        {worker.name}
                                                        <span className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary block uppercase tracking-tighter">{workerDetailsMap.get(worker.id)?.group.groupName || 'No Group'}</span>
                                                    </div>
                                                </label>
                                                {assignedWorkers.some(aw => aw.worker_id === worker.id) ? 
                                                    <UserCheckIcon className="text-primary dark:text-dark-primary" /> : 
                                                    <UserXIcon className="text-text-muted dark:text-dark-text-secondary opacity-30" />
                                                }
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-gray-50 dark:bg-dark-content-area/50 border border-border dark:border-dark-border rounded-xl mt-4 shadow-inner">
                        <h4 className="text-[10px] font-bold text-text-secondary dark:text-dark-text-secondary uppercase tracking-widest flex items-center justify-between mb-3">
                            <span>Selected Workers ({assignedWorkers.length})</span>
                            {assignedWorkers.length > 0 && (
                                <button onClick={clearAllAssignedWorkers} className="text-negative hover:text-negative/80 text-[10px] font-bold uppercase tracking-tighter flex items-center gap-1 transition-colors">
                                    <TrashIcon /> Clear All
                                </button>
                            )}
                        </h4>
                        <div className="mt-2 text-sm max-h-[120px] overflow-y-auto custom-scrollbar">
                            {assignedWorkers.length === 0 ? (
                                <p className="text-[10px] text-text-muted font-bold italic uppercase tracking-tighter">Assign at least one worker to proceed.</p>
                            ) : (
                                <ul className="space-y-2">
                                    {assignedWorkers.map(aw => (
                                        <li key={aw.worker_id} className="flex justify-between items-center text-text-primary dark:text-dark-text-primary bg-white dark:bg-dark-card p-2 rounded-lg border border-border dark:border-dark-border shadow-sm">
                                            <span className="font-medium text-xs">{aw.worker_name} <span className="text-[10px] text-text-muted">({aw.group_name})</span></span>
                                            <button onClick={() => removeAssignedWorker(aw.worker_id)} className="p-1 rounded-full hover:bg-negative/10 text-negative transition-colors">
                                                <XIcon className="w-3.5 h-3.5"/>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};