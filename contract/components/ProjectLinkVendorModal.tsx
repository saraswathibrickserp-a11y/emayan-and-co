
import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, Vendor } from '../types';
import { VENDOR_SERVICE_TYPES } from '../constants';
import { Checkbox } from '../../components/Checkbox';

interface ProjectLinkVendorModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
}

export const ProjectLinkVendorModal: React.FC<ProjectLinkVendorModalProps> = ({ isOpen, onClose, appState, project }) => {
    const [activeTab, setActiveTab] = useState<'link' | 'create'>('link');
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // The real submission is handled by the buttons inside each tab
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Add Vendor to Project"
            size="4xl"
            footer={<></>} // Footer handled by tabs
        >
            <form onSubmit={handleSubmit}>
                <div className="p-1 bg-gray-100 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center space-x-1 max-w-sm mx-auto mb-6">
                    <TabButton id="link" label="Link Existing" activeTab={activeTab} setActiveTab={setActiveTab} />
                    <TabButton id="create" label="Create New" activeTab={activeTab} setActiveTab={setActiveTab} />
                </div>
                {activeTab === 'link' ? <LinkVendorTab appState={appState} project={project} onClose={onClose} /> : <CreateVendorTab appState={appState} project={project} onClose={onClose} />}
            </form>
        </Modal>
    );
};

const TabButton: React.FC<{id: any, label: string, activeTab: any, setActiveTab: any}> = ({ id, label, activeTab, setActiveTab }) => (
     <button type="button" onClick={() => setActiveTab(id)} className="relative px-4 py-2 text-sm font-semibold rounded-lg transition-colors duration-300 w-full">
        {activeTab === id && <motion.div layoutId="vendor-link-tab" className="absolute inset-0 bg-gov-orange rounded-lg shadow-md" />}
        <span className={`relative z-10 transition-colors ${activeTab === id ? 'text-white' : 'text-gov-grey dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'}`}>{label}</span>
    </button>
);

const LinkVendorTab: React.FC<{ appState: GovAppStateHook, project: Project, onClose: () => void }> = ({ appState, project, onClose }) => {
    const { state, linkVendorsToProject } = appState;
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    const availableVendors = useMemo(() => {
        // Safe access to vendor_ids
        const linkedIds = new Set(project.vendor_ids || []);
        return state.vendors.filter(v => !linkedIds.has(v.id) && (v.vendor_name || '').toLowerCase().includes(searchTerm.toLowerCase()));
    }, [state.vendors, project.vendor_ids, searchTerm]);

    const handleLink = () => {
        setIsSaving(true);
        linkVendorsToProject(project.id, selectedIds);
        setTimeout(() => {
            setIsSaving(false);
            onClose();
        }, 300);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <div className="space-y-4">
            <input type="search" placeholder="Search available vendors..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClasses}/>
            <div className="max-h-80 overflow-y-auto border rounded-lg p-2 space-y-1">
                {availableVendors.map(v => (
                    <label key={v.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-pointer">
                        <Checkbox checked={selectedIds.includes(v.id)} onChange={() => setSelectedIds(p => p.includes(v.id) ? p.filter(id => id !== v.id) : [...p, v.id])} />
                        <div>
                            <p className="font-medium">{v.vendor_name}</p>
                            <p className="text-xs text-gov-grey">{v.service_type || 'No service type'}</p>
                        </div>
                    </label>
                ))}
                 {availableVendors.length === 0 && <p className="text-center text-sm text-gov-grey p-4">No available vendors found.</p>}
            </div>
             <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                <button type="button" onClick={handleLink} disabled={isSaving || selectedIds.length === 0} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px] disabled:opacity-50">
                    {isSaving ? <Spinner /> : `Link ${selectedIds.length} Vendor(s)`}
                </button>
            </div>
        </div>
    );
};

const CreateVendorTab: React.FC<{ appState: GovAppStateHook, project: Project, onClose: () => void }> = ({ appState, project, onClose }) => {
    const { addVendorAndLinkToProject } = appState;
    const [formState, setFormState] = useState({ vendor_name: '', contact_person: '', phone_number: '', email: '', service_type: VENDOR_SERVICE_TYPES[0] });
    const [isSaving, setIsSaving] = useState(false);
    
    const handleSubmit = () => {
        if (!formState.vendor_name || !formState.phone_number) {
            alert('Vendor Name and Phone are required.');
            return;
        }
        setIsSaving(true);
        addVendorAndLinkToProject(formState, project.id);
         setTimeout(() => {
            setIsSaving(false);
            onClose();
        }, 300);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <div className="space-y-4">
            <p className="text-sm text-gov-grey">This will create a new vendor in the master list and link it to this project.</p>
            <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2"><label className="text-sm">Vendor Name*</label><input type="text" name="vendor_name" value={formState.vendor_name} onChange={handleChange} className={inputClasses}/></div>
                <div><label className="text-sm">Contact Person</label><input type="text" name="contact_person" value={formState.contact_person} onChange={handleChange} className={inputClasses}/></div>
                <div><label className="text-sm">Phone*</label><input type="text" name="phone_number" value={formState.phone_number} onChange={handleChange} className={inputClasses}/></div>
                <div><label className="text-sm">Email</label><input type="email" name="email" value={formState.email} onChange={handleChange} className={inputClasses}/></div>
                <div><label className="text-sm">Service Type</label><select name="service_type" value={formState.service_type} onChange={handleChange} className={inputClasses}>{VENDOR_SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                <button type="button" onClick={handleSubmit} disabled={isSaving} className="bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[120px]">
                    {isSaving ? <Spinner /> : 'Create & Link'}
                </button>
            </div>
        </div>
    );
};
