
import React from 'react';
import { Project, ProjectStatus, GovAppStateHook } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

interface ProjectDetailHeaderProps {
    project: Project;
    onBack: () => void;
    appState: GovAppStateHook;
}

const StatusPill: React.FC<{ status: ProjectStatus }> = ({ status }) => {
    const colorMap: Record<ProjectStatus, string> = {
        [ProjectStatus.ACTIVE]: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
        [ProjectStatus.COMPLETED]: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
        [ProjectStatus.ON_HOLD]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
        [ProjectStatus.DRAFT]: 'bg-gray-200 text-gray-800 dark:bg-gray-700/50 dark:text-gray-300',
    };
    return (
        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${colorMap[status]}`}>
            {status}
        </span>
    );
};

export const ProjectDetailHeader: React.FC<ProjectDetailHeaderProps> = ({ project, onBack, appState }) => {
    const startDate = new Date(project.start_date);
    const endDate = new Date(project.end_date);
    const duration = Math.ceil(Math.abs(endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;

    // Safe access to supervisor_ids
    const projectManager = project.supervisor_ids && project.supervisor_ids.length > 0 
        ? appState.state.supervisors.find(s => s.id === project.supervisor_ids[0])
        : null;

    return (
        <div className="bg-white dark:bg-gov-black/50 p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800">
            {/* Breadcrumbs and Actions */}
            <div className="flex justify-between items-center mb-4">
                <div className="text-sm font-medium text-gov-grey dark:text-gray-400">
                    <button onClick={onBack} className="hover:text-gov-orange transition-colors">Projects</button>
                    <span className="mx-2">/</span>
                    <span className="text-gov-black dark:text-white">{project.name}</span>
                </div>
                <div className="flex items-center gap-2">
                    {/* Actions have been moved to the FAB */}
                    <button className="text-sm bg-gray-100 dark:bg-gray-800 text-gov-grey dark:text-gray-300 font-semibold py-2 px-3 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Edit Project</button>
                </div>
            </div>

            {/* Main Info */}
            <div className="flex items-center gap-4 mb-2">
                <h1 className="text-3xl font-bold font-display">{project.name}</h1>
                <StatusPill status={project.status} />
            </div>
            <div className="flex items-center gap-6 text-sm text-gov-grey dark:text-gray-400">
                <p><strong>Location:</strong> {project.location}</p>
                {projectManager && <p><strong>Project Manager:</strong> {projectManager.name}</p>}
            </div>
            
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <div>
                    <h4 className="text-sm font-semibold text-gov-grey dark:text-gray-400 mb-2">Duration</h4>
                    <p className="text-xl font-bold">{duration} days</p>
                    <p className="text-xs text-gov-grey dark:text-gray-400">{formatDate(project.start_date)} - {formatDate(project.end_date)}</p>
                </div>
                 <div>
                    <h4 className="text-sm font-semibold text-gov-grey dark:text-gray-400 mb-2">Length</h4>
                    <p className="text-xl font-bold">{project.total_length_km || 'N/A'} km</p>
                    <p className="text-xs text-gov-grey dark:text-gray-400">Total Project Length</p>
                </div>
            </div>
        </div>
    );
};
