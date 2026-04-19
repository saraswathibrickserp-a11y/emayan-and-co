
import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { GovAppStateHook, GovPage } from '../types';

// Import sub-components
import { CompanyProfile } from './settings/CompanyProfile';
import { DesignTokens } from './settings/DesignTokens';
import { AuditLogViewer } from './settings/AuditLogViewer';

type SettingsSection = 'profile' | 'design' | 'master_data' | 'audit_log' | 'system';

interface AdminSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (page: GovPage) => void;
    appState: GovAppStateHook;
}

const NavItem: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
    <button onClick={onClick} className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${active ? 'bg-gov-orange text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
        {label}
    </button>
);

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({ isOpen, onClose, onNavigate, appState }) => {
    const [activeSection, setActiveSection] = useState<SettingsSection>('profile');

    const renderSection = () => {
        switch (activeSection) {
            case 'profile':
                return <CompanyProfile />;
            case 'design':
                return <DesignTokens />;
            case 'master_data':
                return <MasterData onNavigate={onNavigate} />;
            case 'audit_log':
                return <AuditLogViewer appState={appState} />;
            case 'system':
                return <SystemSettings appState={appState} onClose={onClose} />;
            default:
                return null;
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Admin & Settings"
            size="5xl"
            footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Close</button>}
        >
            <div className="flex h-[65vh]">
                {/* Sidebar */}
                <div className="w-1/4 pr-6 border-r border-gray-200 dark:border-gray-700">
                    <nav className="space-y-1">
                        <NavItem label="Company Profile" active={activeSection === 'profile'} onClick={() => setActiveSection('profile')} />
                        <NavItem label="Design Tokens" active={activeSection === 'design'} onClick={() => setActiveSection('design')} />
                        <NavItem label="Master Data" active={activeSection === 'master_data'} onClick={() => setActiveSection('master_data')} />
                        <NavItem label="Audit Log" active={activeSection === 'audit_log'} onClick={() => setActiveSection('audit_log')} />
                        <NavItem label="System" active={activeSection === 'system'} onClick={() => setActiveSection('system')} />
                    </nav>
                </div>
                {/* Content */}
                <div className="w-3/4 pl-6 overflow-y-auto">
                    {renderSection()}
                </div>
            </div>
        </Modal>
    );
};

const MasterData: React.FC<{ onNavigate: (page: GovPage) => void }> = ({ onNavigate }) => {
    const navButtonClasses = "w-full text-left p-4 bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700 hover:border-gov-orange transition-colors";
    return (
        <div>
            <h3 className="text-lg font-bold mb-4">Master Data Management</h3>
            <p className="text-sm text-gov-grey dark:text-gray-400 mb-4">Navigate to the respective sections to manage global master lists.</p>
            <div className="grid grid-cols-2 gap-4">
                <button onClick={() => onNavigate('Supervisors')} className={navButtonClasses}>Supervisors</button>
                <button onClick={() => onNavigate('Vendors')} className={navButtonClasses}>Vendors</button>
            </div>
        </div>
    );
};

const SystemSettings: React.FC<{ appState: GovAppStateHook, onClose: () => void }> = ({ appState, onClose }) => {
    const handleLoadDemoData = () => {
        if (confirm("Are you sure? This will overwrite ALL current data in the Contract Works section.")) {
            appState.loadSeedData();
            onClose();
        }
    };

    return (
        <div>
            <h3 className="text-lg font-bold mb-4">System Settings</h3>
            <div className="p-6 border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 rounded-xl">
                <h4 className="text-red-700 dark:text-red-400 font-bold mb-2">Danger Zone</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Load dummy data for demonstration purposes. <strong>This will erase all existing projects and records.</strong>
                </p>
                <button 
                    onClick={handleLoadDemoData}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
                >
                    Reset & Load Demo Data
                </button>
            </div>
        </div>
    );
};
