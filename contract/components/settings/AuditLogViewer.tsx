import React, { useState, useMemo } from 'react';
import { GovAppStateHook } from '../../types';
import { formatDate } from '../../utils/formatters';

interface AuditLogViewerProps {
    appState: GovAppStateHook;
}

export const AuditLogViewer: React.FC<AuditLogViewerProps> = ({ appState }) => {
    const { state } = appState;
    const [projectFilter, setProjectFilter] = useState('All');
    const [userFilter, setUserFilter] = useState('All');
    const [actionFilter, setActionFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";
    
    const filteredLogs = useMemo(() => {
        // In a real app, audit log would be much larger and paginated/filtered server-side
        // For this demo, we'll just show a placeholder message as the log is empty.
        if (state.audit_log.length === 0) {
            return [];
        }
        return state.audit_log.filter(log => {
            // filtering logic would go here
            return true;
        }).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [state.audit_log, projectFilter, userFilter, actionFilter, searchTerm]);

    return (
        <div>
            <h3 className="text-lg font-bold mb-4">Audit Log</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border dark:border-gray-700">
                 <input type="search" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClasses} />
                 <select value={projectFilter} onChange={e => setProjectFilter(e.target.value)} className={inputClasses}>
                    <option value="All">All Projects</option>
                    {state.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                 </select>
                 <select value={userFilter} onChange={e => setUserFilter(e.target.value)} className={inputClasses}>
                    <option value="All">All Users</option>
                    {/* Placeholder for users */}
                 </select>
                 <select value={actionFilter} onChange={e => setActionFilter(e.target.value)} className={inputClasses}>
                    <option value="All">All Actions</option>
                    <option value="create">Create</option>
                    <option value="update">Update</option>
                    <option value="delete">Delete</option>
                 </select>
            </div>
            <div className="overflow-x-auto max-h-[50vh]">
                 <table className="w-full text-sm text-left">
                    <thead className="sticky top-0 text-xs text-gov-grey dark:text-gray-400 uppercase bg-gov-surface dark:bg-gray-800">
                        <tr>
                            <th className="p-2">Timestamp</th>
                            <th className="p-2">Table</th>
                            <th className="p-2">User</th>
                            <th className="p-2">Action</th>
                            <th className="p-2">Details</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredLogs.length > 0 ? filteredLogs.map(log => (
                             <tr key={log.id}>
                                <td className="p-2 whitespace-nowrap">{formatDate(log.timestamp)}</td>
                                <td className="p-2">{log.table_name}</td>
                                <td className="p-2">{log.user_id}</td>
                                <td className="p-2">{log.action}</td>
                                <td className="p-2 font-mono text-xs">{JSON.stringify(log.new_value)}</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={5} className="text-center py-12 text-gov-grey dark:text-gray-400">
                                    <p>No audit log entries found.</p>
                                    <p className="text-xs">Changes will be logged here automatically.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};