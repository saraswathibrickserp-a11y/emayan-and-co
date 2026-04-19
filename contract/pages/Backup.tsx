
import React, { useState } from 'react';
import { Card } from '../../components/Card';
import { GovAppStateHook } from '../types';
import { toast } from '../../utils/toast';
import { Spinner } from '../../components/Spinner';
import { exportAllDataAsExcel } from '../utils/backup';

interface BackupProps {
    appState: GovAppStateHook;
}

const BackupIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const RestoreIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const SettingsIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>;

export const Backup: React.FC<BackupProps> = ({ appState }) => {
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);

    const handleBackupAll = async () => {
        setIsBackingUp(true);
        toast('Preparing your backup...', 'info');
        try {
            await exportAllDataAsExcel(appState.state);
            toast('Backup created successfully!', 'success');
        } catch (error) {
            console.error('Backup failed:', error);
            toast('Backup failed. See console for details.', 'error');
        } finally {
            setIsBackingUp(false);
        }
    };
    
    const primaryButtonClasses = "w-full flex items-center justify-center gap-3 text-lg font-semibold py-4 px-6 rounded-xl transition-all duration-300 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed";

    return (
        <div className="max-w-4xl mx-auto">
            <Card title="Backup & Restore Data">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
                    {/* Backup Section */}
                    <div className="space-y-4 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-4">
                            <BackupIcon className="w-8 h-8 text-gov-orange" />
                            <h3 className="text-xl font-bold">Create a Backup</h3>
                        </div>
                        <p className="text-sm text-gov-grey dark:text-gray-400">
                            Download a complete snapshot of all your Gov Site data, including projects, ledgers, vendors, and more, into a single structured Excel file.
                        </p>
                        <button
                            onClick={handleBackupAll}
                            disabled={isBackingUp || isRestoring}
                            className={`${primaryButtonClasses} bg-gov-orange text-white hover:opacity-90`}
                        >
                            {isBackingUp ? <Spinner /> : <BackupIcon className="w-6 h-6" />}
                            <span>Backup All Data</span>
                        </button>
                        <p className="text-xs text-center text-gov-grey dark:text-gray-500">
                            To back up a single project, go to the 'Backup' tab inside that project's details page.
                        </p>
                    </div>
                    {/* Restore Section */}
                    <div className="space-y-4 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-4">
                            <RestoreIcon className="w-8 h-8 text-gov-grey dark:text-gray-400" />
                            <h3 className="text-xl font-bold">Restore from Backup</h3>
                        </div>
                        <p className="text-sm text-gov-grey dark:text-gray-400">
                            Upload a previously saved Excel backup file. This will overwrite all existing data. This feature is not yet available.
                        </p>
                        <button
                            disabled={true}
                            className={`${primaryButtonClasses} bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed`}
                        >
                            <RestoreIcon className="w-6 h-6" />
                            <span>Restore Data (Coming Soon)</span>
                        </button>
                    </div>
                </div>
                <div className="mt-6 p-4 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-center gap-4">
                     <div className="text-sm text-gov-grey dark:text-gray-400">
                        <p><strong>Last Backup:</strong> Not recorded</p>
                        <p><strong>Backup Location:</strong> Your browser's "Downloads" folder</p>
                    </div>
                    <button
                        disabled={true}
                        className="flex items-center gap-2 text-sm font-semibold text-gov-grey dark:text-gray-400 py-2 px-4 rounded-lg border border-gray-300 dark:border-gray-700 hover:border-gov-orange dark:hover:border-gov-orange hover:text-gov-orange dark:hover:text-gov-orange transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <SettingsIcon />
                        Manage Backup Settings
                    </button>
                </div>
            </Card>
        </div>
    );
};
