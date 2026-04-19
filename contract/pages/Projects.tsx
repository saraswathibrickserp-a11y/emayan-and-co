
import React, { useState, useMemo, useRef } from 'react';
import { GovAppStateHook, Project, ProjectStatus } from '../types';
import { Card } from '../../components/Card';
import { formatDate, formatCurrency } from '../../utils/formatters';
import { Checkbox } from '../../components/Checkbox';
import { BulkActionsToolbar } from '../../components/BulkActionsToolbar';
import { ActionsMenu, ActionMenuItem, ActionMenuDivider } from '../../components/ActionsMenu';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { ProjectModal } from '../components/ProjectModal';
import { motion } from 'framer-motion';

// Icons
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ViewIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const GridIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>;
const ListIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const KanbanIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/></svg>;

interface ProjectsProps {
    appState: GovAppStateHook;
    onViewProject: (projectId: string) => void;
}

const StatusPill: React.FC<{ status: ProjectStatus }> = ({ status }) => {
    const colorMap: Record<ProjectStatus, string> = {
        [ProjectStatus.ACTIVE]: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
        [ProjectStatus.COMPLETED]: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
        [ProjectStatus.ON_HOLD]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
        [ProjectStatus.DRAFT]: 'bg-gray-200 text-gray-800 dark:bg-gray-700/50 dark:text-gray-300',
    };
    return (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colorMap[status]}`}>
            {status}
        </span>
    );
};

export const Projects: React.FC<ProjectsProps> = ({ appState, onViewProject }) => {
    const { state, deleteProjects } = appState;
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isAllSelected, setIsAllSelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'All'>('All');
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [viewType, setViewType] = useState<'table' | 'grid' | 'kanban'>('table');

    const filteredAndSortedProjects = useMemo(() => {
        let items = state.projects.filter(p => {
            const searchLower = searchTerm.toLowerCase();
            const searchMatch = !searchTerm || 
                p.name.toLowerCase().includes(searchLower) ||
                p.contract_number.toLowerCase().includes(searchLower) ||
                p.location.toLowerCase().includes(searchLower);
            const statusMatch = statusFilter === 'All' || p.status === statusFilter;
            return searchMatch && statusMatch;
        });
        return items.sort((a,b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());
    }, [state.projects, searchTerm, statusFilter]);

    const handleClearSelection = () => {
        setSelectedIds([]);
        setIsAllSelected(false);
    };

    const handleSelectAllOnPage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(filteredAndSortedProjects.map(p => p.id));
            setIsAllSelected(false);
        } else {
            handleClearSelection();
        }
    };
    
    const handleSelectAllAcrossPages = () => {
        setSelectedIds(filteredAndSortedProjects.map(p => p.id));
        setIsAllSelected(true);
    };

    const handleSelectOne = (id: string) => {
        setSelectedIds(prev => {
            const newSelection = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
            if (isAllSelected && newSelection.length < filteredAndSortedProjects.length) {
                setIsAllSelected(false);
            }
            return newSelection;
        });
    };
    const handleAddNew = () => {
        setEditingProject(null);
        setIsModalOpen(true);
    };
    const handleEdit = (project: Project) => {
        setEditingProject(project);
        setIsModalOpen(true);
        setActiveMenuId(null);
    };
    const handleDeleteSelected = async () => {
        setIsProcessing(true);
        await new Promise(res => setTimeout(res, 300));
        deleteProjects(selectedIds);
        handleClearSelection();
        setIsConfirmModalOpen(false);
        setIsProcessing(false);
    };
    const handleDelete = (id: string) => {
        setConfirmDeleteId(id);
        setActiveMenuId(null);
    };
    const executeDelete = () => {
        if (confirmDeleteId) {
            deleteProjects([confirmDeleteId]);
            setConfirmDeleteId(null);
        }
    };

    const isIndeterminate = selectedIds.length > 0 && selectedIds.length < filteredAndSortedProjects.length;
    const isHeaderChecked = filteredAndSortedProjects.length > 0 && selectedIds.length === filteredAndSortedProjects.length;
    
    const controlClasses = "text-sm font-medium bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gov-grey dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition";
    const primaryButtonClasses = "bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity text-sm shadow-md";

    return (
        <div className="space-y-6">
            <Card title={`Projects (${filteredAndSortedProjects.length})`} contentClassName="p-0">
                <BulkActionsToolbar
                    selectedCount={selectedIds.length}
                    totalCount={filteredAndSortedProjects.length}
                    onClearSelection={handleClearSelection}
                    onSelectAll={handleSelectAllAcrossPages}
                    isAllSelected={isAllSelected}
                    isProcessing={isProcessing}
                >
                    <button
                        onClick={() => setIsConfirmModalOpen(true)}
                        className="p-2 px-3 flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"
                        title="Delete selected items"
                    >
                        <TrashIcon />
                        <span className="hidden sm:inline">Delete</span>
                    </button>
                </BulkActionsToolbar>

                <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                         <div className="w-full sm:w-auto flex-grow max-w-xs">
                             <input type="search" placeholder="Search projects..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={`${controlClasses} w-full`} />
                         </div>
                         <div className="flex items-center gap-4 w-full sm:w-auto">
                            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                                <button 
                                    onClick={() => setViewType('table')}
                                    className={`p-1.5 rounded-md transition-all ${viewType === 'table' ? 'bg-white dark:bg-gray-700 shadow-sm text-gov-orange' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                    title="Table View"
                                >
                                    <ListIcon />
                                </button>
                                <button 
                                    onClick={() => setViewType('grid')}
                                    className={`p-1.5 rounded-md transition-all ${viewType === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm text-gov-orange' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                    title="Grid View"
                                >
                                    <GridIcon />
                                </button>
                                <button 
                                    onClick={() => setViewType('kanban')}
                                    className={`p-1.5 rounded-md transition-all ${viewType === 'kanban' ? 'bg-white dark:bg-gray-700 shadow-sm text-gov-orange' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                    title="Kanban View"
                                >
                                    <KanbanIcon />
                                </button>
                            </div>
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className={`${controlClasses} w-full sm:w-auto`}>
                                <option value="All">All Statuses</option>
                                {Object.values(ProjectStatus).map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <button onClick={handleAddNew} className={`${primaryButtonClasses} w-full sm:w-auto`}>+ New Project</button>
                         </div>
                    </div>
                </div>

                {/* Desktop Views */}
                <div className="hidden md:block">
                    {viewType === 'table' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800/50">
                                    <tr>
                                        <th scope="col" className="p-4 w-4"><Checkbox indeterminate={isIndeterminate} checked={isHeaderChecked} onChange={handleSelectAllOnPage} /></th>
                                        <th className="p-4 font-semibold">Project Name</th>
                                        <th className="p-4 font-semibold">Dates</th>
                                        <th className="p-4 font-semibold text-right">Contract Estimate</th>
                                        <th className="p-4 font-semibold text-center">Supervisors</th>
                                        <th className="p-4 font-semibold text-center">Status</th>
                                        <th className="p-4 font-semibold text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                                    {filteredAndSortedProjects.map(project => {
                                        const supervisorsCount = project.supervisor_ids?.length || 0;
                                        const menuItems: (ActionMenuItem | ActionMenuDivider)[] = [
                                            { label: 'View Details', icon: <ViewIcon/>, action: () => onViewProject(project.id) },
                                            { label: 'Edit Project', icon: <EditIcon/>, action: () => handleEdit(project) },
                                            { type: 'divider' },
                                            { label: 'Delete Project', icon: <TrashIcon/>, action: () => handleDelete(project.id), className: 'text-gov-danger' },
                                        ];
                                        return (
                                        <tr key={project.id} onClick={() => onViewProject(project.id)} className={`even:bg-gray-50/50 dark:even:bg-gray-800/10 hover:bg-gray-100 dark:hover:bg-gray-800/30 transition-colors cursor-pointer ${selectedIds.includes(project.id) ? 'bg-gov-orange/10 dark:bg-gov-orange/20' : ''}`}>
                                            <td className="p-4" onClick={e => e.stopPropagation()}><Checkbox checked={selectedIds.includes(project.id)} onChange={() => handleSelectOne(project.id)} /></td>
                                            <td className="p-4 font-medium">
                                                <div>{project.name}</div>
                                                <div className="text-xs text-gov-grey dark:text-gray-400 font-mono">{project.contract_number}</div>
                                            </td>
                                            <td className="p-4 text-gov-grey dark:text-gray-400">{formatDate(project.start_date)} to {formatDate(project.end_date)}</td>
                                            <td className="p-4 text-right font-mono font-semibold">{formatCurrency(project.contract_estimate)}</td>
                                            <td className="p-4 text-center text-gov-grey dark:text-gray-400">{supervisorsCount}</td>
                                            <td className="p-4 text-center"><StatusPill status={project.status} /></td>
                                            <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                                                <ActionsMenu items={menuItems} isOpen={activeMenuId === project.id} onToggle={() => setActiveMenuId(activeMenuId === project.id ? null : project.id)} onClose={() => setActiveMenuId(null)} />
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {viewType === 'grid' && (
                        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                            {filteredAndSortedProjects.map(project => {
                                const supervisorsCount = project.supervisor_ids?.length || 0;
                                return (
                                    <motion.div 
                                        key={project.id} 
                                        layout
                                        onClick={() => onViewProject(project.id)}
                                        className={`group relative bg-white dark:bg-dark-card rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden ${selectedIds.includes(project.id) ? 'border-gov-orange ring-1 ring-gov-orange' : 'border-gray-200 dark:border-gray-800 hover:border-gov-orange/50 hover:shadow-xl hover:shadow-gov-orange/5'}`}
                                    >
                                        <div className="p-5 space-y-4">
                                            <div className="flex justify-between items-start">
                                                <div className="space-y-1">
                                                    <h3 className="font-bold text-lg leading-tight group-hover:text-gov-orange transition-colors">{project.name}</h3>
                                                    <p className="text-xs text-gov-grey dark:text-gray-500 font-mono tracking-wider uppercase">{project.contract_number}</p>
                                                </div>
                                                <StatusPill status={project.status} />
                                            </div>
                                            
                                            <div className="grid grid-cols-2 gap-4 py-4 border-y border-gray-50 dark:border-gray-800/50">
                                                <div className="space-y-1">
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Estimate</p>
                                                    <p className="font-mono font-bold text-sm">{formatCurrency(project.contract_estimate)}</p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Supervisors</p>
                                                    <p className="font-bold text-sm">{supervisorsCount}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-2">
                                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                                    <span>{formatDate(project.start_date)}</span>
                                                </div>
                                                <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                                    <Checkbox checked={selectedIds.includes(project.id)} onChange={() => handleSelectOne(project.id)} />
                                                    <button 
                                                        onClick={() => handleEdit(project)}
                                                        className="p-2 text-gray-400 hover:text-gov-orange transition-colors"
                                                    >
                                                        <EditIcon />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        {/* Progress bar simulation */}
                                        <div className="absolute bottom-0 left-0 h-1 bg-gov-orange/10 w-full">
                                            <div className="h-full bg-gov-orange" style={{ width: project.status === ProjectStatus.COMPLETED ? '100%' : project.status === ProjectStatus.ACTIVE ? '45%' : '0%' }}></div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}

                    {viewType === 'kanban' && (
                        <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[600px]">
                            {Object.values(ProjectStatus).map(status => {
                                const projectsInStatus = filteredAndSortedProjects.filter(p => p.status === status);
                                return (
                                    <div key={status} className="flex flex-col gap-4">
                                        <div className="flex items-center justify-between px-2">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-bold text-sm uppercase tracking-widest text-gray-500">{status}</h3>
                                                <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] font-bold px-2 py-0.5 rounded-full">{projectsInStatus.length}</span>
                                            </div>
                                        </div>
                                        <div className="flex-1 bg-gray-50/50 dark:bg-gray-900/20 rounded-2xl p-3 space-y-3 border border-dashed border-gray-200 dark:border-gray-800">
                                            {projectsInStatus.map(project => (
                                                <motion.div 
                                                    key={project.id}
                                                    layout
                                                    onClick={() => onViewProject(project.id)}
                                                    className="bg-white dark:bg-dark-card p-4 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md hover:border-gov-orange/30 transition-all cursor-pointer group"
                                                >
                                                    <h4 className="font-bold text-sm mb-1 group-hover:text-gov-orange transition-colors">{project.name}</h4>
                                                    <p className="text-[10px] text-gray-400 font-mono mb-3">{project.contract_number}</p>
                                                    <div className="flex items-center justify-between text-[10px] font-bold text-gray-500">
                                                        <span>{formatCurrency(project.contract_estimate)}</span>
                                                        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                                            <button onClick={() => handleEdit(project)} className="opacity-0 group-hover:opacity-100 transition-opacity"><EditIcon /></button>
                                                            <Checkbox checked={selectedIds.includes(project.id)} onChange={() => handleSelectOne(project.id)} />
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ))}
                                            {projectsInStatus.length === 0 && (
                                                <div className="h-24 flex items-center justify-center border-2 border-dashed border-gray-100 dark:border-gray-800/50 rounded-xl">
                                                    <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">No Projects</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
                 {/* Mobile Card View */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden p-4">
                    {filteredAndSortedProjects.map(project => {
                         const supervisorsCount = project.supervisor_ids?.length || 0;
                        return (
                        <motion.div key={project.id} layout onClick={() => onViewProject(project.id)} className={`bg-white dark:bg-dark-card rounded-xl shadow-md p-4 border transition-all duration-200 cursor-pointer ${selectedIds.includes(project.id) ? 'border-gov-orange ring-2 ring-gov-orange/20' : 'border-gray-200 dark:border-gray-700'}`}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold text-lg">{project.name}</p>
                                    <p className="text-xs text-gov-grey dark:text-gray-400 font-mono">{project.contract_number}</p>
                                </div>
                                <StatusPill status={project.status}/>
                            </div>
                            <div className="space-y-2 text-sm mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                               <p><b>Estimate:</b> <span className="font-mono">{formatCurrency(project.contract_estimate)}</span></p>
                               <p><b>Dates:</b> {formatDate(project.start_date)} - {formatDate(project.end_date)}</p>
                               <p><b>Supervisors:</b> {supervisorsCount}</p>
                            </div>
                            <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-200 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
                                <Checkbox checked={selectedIds.includes(project.id)} onChange={() => handleSelectOne(project.id)} />
                                <button onClick={() => handleEdit(project)} className="text-gov-orange hover:opacity-80 transition-colors text-sm font-medium">Edit</button>
                            </div>
                        </motion.div>
                    )})}
                </div>

                {filteredAndSortedProjects.length === 0 && (
                    <div className="text-center py-12 text-gov-grey dark:text-gray-400">
                        <p className="font-semibold">No projects found.</p>
                        <p className="text-sm">Try adjusting your filters or search terms.</p>
                    </div>
                )}
            </Card>

            {isModalOpen && (
                <ProjectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} appState={appState} projectToEdit={editingProject} />
            )}
             {isConfirmModalOpen && (
                <ConfirmationModal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} onConfirm={handleDeleteSelected} title="Confirm Deletion" variant="destructive" confirmText="Delete" isConfirming={isProcessing}>
                    <p>Are you sure you want to delete {selectedIds.length} selected project(s)?</p>
                    <p className="mt-2 font-semibold">This action cannot be undone.</p>
                </ConfirmationModal>
            )}
            {confirmDeleteId && (
                <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={executeDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete this project?</p>
                </ConfirmationModal>
            )}
        </div>
    );
};
