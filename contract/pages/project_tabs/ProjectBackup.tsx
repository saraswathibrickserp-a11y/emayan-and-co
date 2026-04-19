
import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { GovAppStateHook, Project } from '../../types';
import { toast } from '../../../utils/toast';
import { Spinner } from '../../../components/Spinner';
import { exportProjectDataAsExcel } from '../../utils/backup';

interface ProjectBackupProps {
    project: Project;
    appState: GovAppStateHook;
}

const BackupIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;

export const ProjectBackup: React.FC<ProjectBackupProps> = ({ project, appState }) => {
    const [isBackingUp, setIsBackingUp] = useState(false);

    const handleBackupProject = async () => {
        setIsBackingUp(true);
        toast('Preparing project backup...', 'info');
        try {
            await exportProjectDataAsExcel(appState.state, project);
            toast('Project backup created successfully!', 'success');
        } catch (error) {
            console.error('Project backup failed:', error);
            toast('Project backup failed. See console for details.', 'error');
        } finally {
            setIsBackingUp(false);
        }
    };

    const primaryButtonClasses = "w-full flex items-center justify-center gap-3 text-lg font-semibold py-4 px-6 rounded-xl transition-all duration-300 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed";

    return (
        <div className="max-w-2xl mx-auto">
            <Card title="Project Backup">
                 <div className="space-y-4 p-4 text-center">
                    <BackupIcon className="w-12 h-12 text-gov-orange mx-auto" />
                    <h3 className="text-xl font-bold">Backup This Project</h3>
                    <p className="text-sm text-gov-grey dark:text-gray-400 max-w-md mx-auto">
                        Download all data exclusively related to "{project.name}", including ledgers, expenses, bills, and linked records, into a single structured Excel file.
                    </p>
                    <div className="pt-4">
                        <button
                            onClick={handleBackupProject}
                            disabled={isBackingUp}
                            className={`${primaryButtonClasses} bg-gov-orange text-white hover:opacity-90 max-w-sm mx-auto`}
                        >
                            {isBackingUp ? <Spinner /> : <BackupIcon className="w-6 h-6" />}
                            <span>Backup "{project.name}"</span>
                        </button>
                    </div>
                </div>
            </Card>
        </div>
    );
};
