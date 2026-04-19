
import React, { useState, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, Supervisor } from '../types';
import { Checkbox } from '../../components/Checkbox';

interface ProjectLinkSupervisorModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
}

export const ProjectLinkSupervisorModal: React.FC<ProjectLinkSupervisorModalProps> = ({ isOpen, onClose, appState, project }) => {
    const { state, linkSupervisorsToProject } = appState;
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    const availableSupervisors = useMemo(() => {
        // Safe access to supervisor_ids
        const assignedIds = new Set(project.supervisor_ids || []);
        return state.supervisors
            .filter(s => !assignedIds.has(s.id) && s.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .sort((a,b) => (a.name || '').localeCompare(b.name || ''));
    }, [state.supervisors, project.supervisor_ids, searchTerm]);

    const handleLink = () => {
        setIsSaving(true);
        linkSupervisorsToProject(project.id, selectedIds);
        setTimeout(() => {
            setIsSaving(false);
            onClose();
        }, 300);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Assign Supervisor to Project"
            size="lg"
            footer={
                <>
                    <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                    <button type="button" onClick={handleLink} disabled={isSaving || selectedIds.length === 0} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px] disabled:opacity-50">
                        {isSaving ? <Spinner /> : `Assign ${selectedIds.length} Supervisor(s)`}
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                <input type="search" placeholder="Search available supervisors..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClasses}/>
                <div className="max-h-80 overflow-y-auto border rounded-lg p-2 space-y-1">
                    {availableSupervisors.map(s => (
                        <label key={s.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-pointer">
                            <Checkbox checked={selectedIds.includes(s.id)} onChange={() => setSelectedIds(p => p.includes(s.id) ? p.filter(id => id !== s.id) : [...p, s.id])} />
                            <div>
                                <p className="font-medium">{s.name}</p>
                                <p className="text-xs text-gov-grey">{s.phone || 'No phone'}</p>
                            </div>
                        </label>
                    ))}
                    {availableSupervisors.length === 0 && <p className="text-center text-sm text-gov-grey p-4">No available supervisors found.</p>}
                </div>
            </div>
        </Modal>
    );
};
