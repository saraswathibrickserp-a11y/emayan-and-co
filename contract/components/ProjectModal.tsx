
import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, ProjectStatus } from '../types';
import { toast } from '../utils/toast';

interface ProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    projectToEdit?: Project | null;
}

const getTodayDateString = (): string => new Date().toISOString().split('T')[0];

export const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, onClose, appState, projectToEdit }) => {
    const isEditMode = !!projectToEdit;
    const { addProject, updateProject } = appState;
    
    const [formState, setFormState] = useState({
        name: '',
        contract_number: '',
        location: '',
        department: '',
        start_date: '',
        end_date: '',
        status: ProjectStatus.DRAFT,
        contract_estimate: '',
        total_length_km: '',
        notes: '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (projectToEdit) {
            setFormState({
                name: projectToEdit.name,
                contract_number: projectToEdit.contract_number,
                location: projectToEdit.location,
                department: projectToEdit.department || '',
                start_date: projectToEdit.start_date,
                end_date: projectToEdit.end_date,
                status: projectToEdit.status,
                contract_estimate: String(projectToEdit.contract_estimate),
                total_length_km: String(projectToEdit.total_length_km || ''),
                notes: projectToEdit.notes || '',
            });
        } else {
            setFormState({
                name: '',
                contract_number: '',
                location: '',
                department: '',
                start_date: getTodayDateString(),
                end_date: '',
                status: ProjectStatus.DRAFT,
                contract_estimate: '',
                total_length_km: '',
                notes: '',
            });
        }
        setErrors({});
    }, [projectToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formState.name.trim()) newErrors.name = "Project Name is required.";
        if (!formState.location.trim()) newErrors.location = "Location is required.";
        if (!formState.start_date) newErrors.start_date = "Start Date is required.";
        if (!formState.end_date) newErrors.end_date = "End Date is required."; // Added required check for End Date
        
        if ((parseFloat(formState.contract_estimate) || 0) <= 0) {
            newErrors.contract_estimate = "Contract Estimate must be greater than 0.";
        }
        if (formState.end_date && formState.start_date > formState.end_date) {
            newErrors.end_date = "End Date cannot be before Start Date.";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        
        setIsSaving(true);
        const projectData = {
            ...formState,
            contract_estimate: parseFloat(formState.contract_estimate) || 0,
            total_length_km: formState.total_length_km ? parseFloat(formState.total_length_km) : undefined,
            department: formState.department.trim() || undefined,
        };

        setTimeout(() => {
            if (isEditMode) {
                updateProject({ ...projectToEdit, ...projectData });
            } else {
                addProject(projectData);
            }
            setIsSaving(false);
            onClose();
        }, 500);
    };
    
    const duration = useMemo(() => {
        if (!formState.start_date || !formState.end_date) return null;
        const start = new Date(formState.start_date);
        const end = new Date(formState.end_date);
        if (start > end) return null;
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return `${diffDays} day(s)`;
    }, [formState.start_date, formState.end_date]);

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";
    const errorInputClasses = "border-red-500 dark:border-red-500 focus:ring-red-500/50";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? 'Edit Project' : 'Create New Project'}
            fullScreen
            footer={
                <div className="flex justify-between items-center w-full">
                    <div className="text-xs text-gov-grey dark:text-gray-500 font-mono">
                        Press <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-700">Esc</kbd> to cancel
                    </div>
                    <div className="flex gap-3">
                        <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium px-6 py-2.5 rounded-xl hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                        <button type="submit" form="project-form" disabled={isSaving} className="bg-gov-orange text-white font-bold py-2.5 px-8 rounded-xl hover:opacity-90 transition-all shadow-lg min-w-[160px] flex items-center justify-center">
                            {isSaving ? <Spinner /> : isEditMode ? 'Save Changes' : 'Create Project'}
                        </button>
                    </div>
                </div>
            }
        >
            <form id="project-form" onSubmit={handleSubmit} className="max-w-5xl mx-auto py-8 px-4">
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                     {/* Left Column: Primary Info */}
                     <div className="lg:col-span-2 space-y-8">
                        <section className="bg-gov-surface dark:bg-gray-800/30 p-6 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-gov-blue">
                                <span className="w-1.5 h-6 bg-gov-blue rounded-full"></span>
                                Primary Information
                            </h3>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Project Name*</label>
                                    <input type="text" name="name" value={formState.name} onChange={handleChange} className={`${inputClasses} text-lg font-semibold ${errors.name && errorInputClasses}`} placeholder="Enter project name..." />
                                    {errors.name && <p className="text-red-500 text-xs mt-1 font-medium">{errors.name}</p>}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Contract Number</label>
                                        <input type="text" name="contract_number" value={formState.contract_number} onChange={handleChange} className={`${inputClasses} font-mono`} placeholder="e.g. CN-2024-001" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Location*</label>
                                        <input type="text" name="location" value={formState.location} onChange={handleChange} className={`${inputClasses} ${errors.location && errorInputClasses}`} placeholder="Project site location..." />
                                        {errors.location && <p className="text-red-500 text-xs mt-1 font-medium">{errors.location}</p>}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Department</label>
                                    <input type="text" name="department" value={formState.department} onChange={handleChange} className={inputClasses} placeholder="e.g., Highways Department"/>
                                </div>
                            </div>
                        </section>

                        <section className="bg-gov-surface dark:bg-gray-800/30 p-6 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-gov-blue">
                                <span className="w-1.5 h-6 bg-gov-blue rounded-full"></span>
                                Additional Details
                            </h3>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Notes & Description</label>
                                    <textarea name="notes" value={formState.notes} onChange={handleChange} rows={4} className={inputClasses} placeholder="Any additional information about the project..." />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Attach Contract / Documents</label>
                                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-700 border-dashed rounded-xl hover:border-gov-orange transition-colors cursor-pointer group">
                                        <div className="space-y-1 text-center">
                                            <svg className="mx-auto h-12 w-12 text-gray-400 group-hover:text-gov-orange transition-colors" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                            <div className="flex text-sm text-gray-600 dark:text-gray-400">
                                                <label className="relative cursor-pointer bg-transparent rounded-md font-medium text-gov-orange hover:text-gov-orange/80 focus-within:outline-none">
                                                    <span>Upload a file</span>
                                                    <input type="file" className="sr-only" />
                                                </label>
                                                <p className="pl-1">or drag and drop</p>
                                            </div>
                                            <p className="text-xs text-gray-500">PDF, PNG, JPG up to 10MB</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                     </div>

                     {/* Right Column: Financials & Timeline */}
                     <div className="space-y-8">
                        <section className="bg-gov-surface dark:bg-gray-800/30 p-6 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-gov-blue">
                                <span className="w-1.5 h-6 bg-gov-blue rounded-full"></span>
                                Financials
                            </h3>
                            <div className="space-y-6">
                                <div className="relative">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Contract Estimate (₹)*</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₹</span>
                                        <input type="number" name="contract_estimate" value={formState.contract_estimate} onChange={handleChange} className={`${inputClasses} pl-8 text-lg font-bold text-gov-orange ${errors.contract_estimate && errorInputClasses}`} placeholder="0.00" />
                                    </div>
                                    {errors.contract_estimate && <p className="text-red-500 text-xs mt-1 font-medium">{errors.contract_estimate}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Total Length (km)</label>
                                    <div className="relative">
                                        <input type="number" step="0.1" name="total_length_km" value={formState.total_length_km} onChange={handleChange} className={`${inputClasses} pr-12 font-semibold`} placeholder="e.g. 15.5" />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold uppercase">KM</span>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="bg-gov-surface dark:bg-gray-800/30 p-6 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-gov-blue">
                                <span className="w-1.5 h-6 bg-gov-blue rounded-full"></span>
                                Timeline & Status
                            </h3>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Status</label>
                                    <select name="status" value={formState.status} onChange={handleChange} className={`${inputClasses} font-bold`}>
                                        {Object.values(ProjectStatus).map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Start Date*</label>
                                        <input type="date" name="start_date" value={formState.start_date} onChange={handleChange} className={`${inputClasses} ${errors.start_date && errorInputClasses}`} />
                                        {errors.start_date && <p className="text-red-500 text-xs mt-1 font-medium">{errors.start_date}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">End Date*</label>
                                        <input type="date" name="end_date" value={formState.end_date} onChange={handleChange} className={`${inputClasses} ${errors.end_date && errorInputClasses}`} />
                                        {errors.end_date && <p className="text-red-500 text-xs mt-1 font-medium">{errors.end_date}</p>}
                                    </div>
                                </div>
                                {duration && (
                                    <div className="p-4 text-center bg-gov-orange/5 dark:bg-gov-orange/10 rounded-xl border border-gov-orange/20">
                                        <p className="text-xs text-gov-orange font-bold uppercase tracking-wider mb-1">Total Project Duration</p>
                                        <p className="text-xl font-black text-gov-orange">{duration}</p>
                                    </div>
                                )}
                            </div>
                        </section>
                     </div>
                 </div>
            </form>
        </Modal>
    );
};
