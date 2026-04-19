
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppStateHook, Material, OpeningStock, OpeningStockItem, CompanyProfile } from '../types';
import { formatNumber, formatCurrency } from '../utils/formatters';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { toast } from '../utils/toast';
import { Spinner } from '../components/Spinner';

const Building2 = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>;
const BrickWall = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 9v6"/><path d="M9 12h6"/><path d="M15 6H9"/><path d="M15 18H9"/><path d="M6 9H3v6h3"/><path d="M21 9h-3v6h3"/></svg>;
const Boxes = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
const SlidersHorizontal = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>;
const ChevronRight = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>;

type SettingSectionId = 'company' | 'recipe' | 'openingStock' | 'openingBricks' | 'app';

interface SettingItemProps {
    id: SettingSectionId;
    icon: React.ReactNode;
    title: string;
    activeSection: SettingSectionId | null;
    onClick: (id: SettingSectionId) => void;
}

const SettingItem: React.FC<SettingItemProps> = ({ id, icon, title, activeSection, onClick }) => {
    const isActive = activeSection === id;
    return (
        <button
            onClick={() => onClick(id)}
            className={`w-full flex items-center p-4 rounded-xl text-left transition-all duration-300 ${isActive ? 'bg-primary/5 dark:bg-dark-primary/20' : 'hover:bg-gray-50 dark:hover:bg-dark-border/20'}`}
            aria-expanded={isActive}
        >
            <div className={`mr-4 p-2 rounded-lg ${isActive ? 'bg-primary/10 text-primary dark:bg-dark-primary/30 dark:text-dark-primary' : 'bg-gray-50 dark:bg-dark-border text-text-muted dark:text-dark-text-secondary'}`}>{icon}</div>
            <span className="flex-1 font-bold text-lg text-text-primary dark:text-dark-text-primary">{title}</span>
            <ChevronRight className={`w-6 h-6 text-text-muted dark:text-dark-text-secondary transition-transform duration-300 ${isActive ? 'rotate-90' : 'rotate-0'}`} />
        </button>
    );
};


export const Settings: React.FC<{ appState: AppStateHook; }> = ({ appState }) => {
    const [activeSection, setActiveSection] = useState<SettingSectionId | null>(null);

    const toggleSection = (id: SettingSectionId) => {
        setActiveSection(prev => (prev === id ? null : id));
    };
    
    const settingsList: { id: SettingSectionId, icon: React.ReactNode, title: string, content: React.ReactNode }[] = [
        { id: 'company', icon: <Building2 className="w-6 h-6"/>, title: "Company Profile", content: <CompanyProfileSection appState={appState} /> },
        { id: 'recipe', icon: <BrickWall className="w-6 h-6"/>, title: "Default Brick Recipe", content: <BrickRecipeSection appState={appState} /> },
        { id: 'openingStock', icon: <Boxes className="w-6 h-6"/>, title: "Opening Stock (Materials)", content: <OpeningStockMaterialsSection appState={appState} /> },
        { id: 'openingBricks', icon: <Boxes className="w-6 h-6"/>, title: "Opening Brick Stock", content: <OpeningBrickStockSection appState={appState} /> },
        { id: 'app', icon: <SlidersHorizontal className="w-6 h-6"/>, title: "App Settings", content: <AppSettingsSection appState={appState} /> },
    ];
    
    return (
        <div className="max-w-4xl mx-auto space-y-2 pb-20">
            <h1 className="text-3xl font-display font-bold text-text-primary dark:text-dark-text-primary mb-6">Settings</h1>
            <div className="bg-white dark:bg-dark-card/80 rounded-2xl shadow-main border border-border dark:border-dark-border p-4 space-y-2">
                {settingsList.map(item => (
                    <React.Fragment key={item.id}>
                        <SettingItem
                            id={item.id}
                            icon={item.icon}
                            title={item.title}
                            activeSection={activeSection}
                            onClick={toggleSection}
                        />
                        <AnimatePresence>
                            {activeSection === item.id && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                                    className="overflow-hidden"
                                >
                                    <div className="p-4 md:p-6 border-t border-border dark:border-dark-border">
                                        {item.content}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

const CompanyProfileSection: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state, updateCompanyProfile } = appState;
    const [profile, setProfile] = useState(state.settings.companyProfile);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (state.settings.companyProfile) setProfile(state.settings.companyProfile);
    }, [state.settings.companyProfile]);

    const handleFieldChange = (field: keyof CompanyProfile, value: string) => {
        setProfile(prev => ({ ...prev, [field]: value }));
    };

    const onSave = async () => {
        setIsSaving(true);
        const success = await updateCompanyProfile(profile);
        setIsSaving(false);
        if (success) toast('Profile updated!', 'success');
    };
    
    const inputClasses = "w-full px-3 py-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text-primary shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm transition-all";

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative group">
                    <img src={profile.logo || 'https://via.placeholder.com/96'} alt="Logo" className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-dark-card shadow-md" />
                </div>
                <div className="flex-1 w-full">
                    <label className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest block mb-1">Company Name</label>
                    <input type="text" value={profile.name} onChange={(e) => handleFieldChange('name', e.target.value)} className="text-xl font-bold bg-gray-50 dark:bg-dark-background border border-border dark:border-dark-border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-primary/50 transition-all text-text-primary dark:text-dark-text-primary" />
                </div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest block mb-1">Owner Name</label><input type="text" value={profile.ownerName} onChange={(e) => handleFieldChange('ownerName', e.target.value)} className={inputClasses} /></div>
                <div><label className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest block mb-1">GST Number</label><input type="text" value={profile.gst} onChange={(e) => handleFieldChange('gst', e.target.value)} className={inputClasses} /></div>
            </div>
             <div>
                <label className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest block mb-1">Business Address</label>
                <textarea value={profile.address} onChange={(e) => handleFieldChange('address', e.target.value)} rows={3} className={inputClasses}></textarea>
            </div>
            <div className="pt-4 border-t border-border dark:border-dark-border flex justify-end">
                <button onClick={onSave} disabled={isSaving} className="bg-primary text-white font-bold uppercase tracking-widest py-2.5 px-6 rounded-xl hover:bg-primary-hover shadow-md transition-all active:scale-95 disabled:opacity-50 text-sm">
                    {isSaving ? <Spinner className="h-4 w-4" /> : 'Save Changes'}
                </button>
            </div>
        </div>
    );
};

const BrickRecipeSection: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state, updateRecipe } = appState;
    const [localRecipe, setLocalRecipe] = useState<Record<string, number>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (state.recipe) setLocalRecipe(state.recipe);
    }, [state.recipe]);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            for (const material of Object.keys(localRecipe)) {
                if (localRecipe[material] !== state.recipe[material]) {
                    await updateRecipe(material as Material, localRecipe[material]);
                }
            }
            toast('Recipe updated!', 'success');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <table className="w-full">
                <tbody>
                    {state.materials.map(material => (
                        <tr key={material} className="border-b border-border/50 dark:border-dark-border/50 last:border-0">
                            <td className="py-3 font-bold text-text-primary dark:text-dark-text-primary">{material}</td>
                            <td className="py-3"><input type="number" step="0.001" value={localRecipe[material] ?? 0} onChange={(e) => setLocalRecipe(p => ({ ...p, [material]: parseFloat(e.target.value) || 0 }))} className="w-32 px-3 py-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 outline-none transition-all" /></td>
                            <td className="py-3 pl-2 text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest">KG / Brick</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="pt-4 border-t border-border dark:border-dark-border flex justify-end">
                <button onClick={handleSave} disabled={isSaving} className="bg-primary text-white font-bold uppercase tracking-widest py-2 px-6 rounded-xl hover:bg-primary-hover shadow-md transition-all text-sm">
                    {isSaving ? <Spinner className="h-4 w-4" /> : 'Update Recipe'}
                </button>
            </div>
        </div>
    );
};

const OpeningStockMaterialsSection: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state, updateOpeningStock } = appState;
    const [localStock, setLocalStock] = useState<OpeningStock>(state.openingStock);
    useEffect(() => setLocalStock(state.openingStock), [state.openingStock]);
    const handleSave = () => { (Object.entries(localStock) as [Material, OpeningStockItem][]).forEach(([m, i]) => updateOpeningStock(m, i.quantity, i.price)); toast('Saved!', 'success'); };

    return (
        <div className="space-y-4">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-dark-row-alt text-[10px] uppercase font-bold text-text-muted dark:text-dark-text-secondary tracking-widest border-b border-border dark:border-dark-border">
                        <tr>
                            <th className="px-4 py-3 text-left">Material</th>
                            <th className="px-4 py-3 text-left">Qty (KG)</th>
                            <th className="px-4 py-3 text-left">Rate (₹)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border dark:divide-dark-border bg-white dark:bg-transparent">
                        {state.materials.map(m => (
                            <tr key={m} className="hover:bg-gray-50 dark:hover:bg-dark-primary/10 transition-colors">
                                <td className="px-4 py-3 font-bold text-text-primary dark:text-dark-text-primary">{m}</td>
                                <td className="px-4 py-3"><input type="number" value={localStock[m]?.quantity || 0} onChange={e => setLocalStock(p => ({ ...p, [m]: { ...p[m], quantity: parseFloat(e.target.value) || 0 } }))} className="w-24 p-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 outline-none transition-all" /></td>
                                <td className="px-4 py-3"><input type="number" step="0.01" value={localStock[m]?.price || 0} onChange={e => setLocalStock(p => ({ ...p, [m]: { ...p[m], price: parseFloat(e.target.value) || 0 } }))} className="w-24 p-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 outline-none transition-all" /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-end pt-4 border-t border-border dark:border-dark-border">
                <button onClick={handleSave} className="bg-primary text-white font-bold uppercase tracking-widest px-6 py-2.5 rounded-xl hover:bg-primary-hover shadow-md transition-all text-sm">Save Stock</button>
            </div>
        </div>
    );
};

const OpeningBrickStockSection: React.FC<{ appState: AppStateHook }> = ({ appState }) => {
    const { state, updateOpeningBrickStock } = appState;
    const [quantity, setQuantity] = useState('0');
    const [value, setValue] = useState('0');
    useEffect(() => { setQuantity(String(state.settings.openingBrickStock || 0)); setValue(String(state.settings.openingBrickValue || 0)); }, [state.settings]);
    return (
        <div className="space-y-4">
             <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest block mb-1">Brick Count</label><input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full p-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 outline-none transition-all"/></div>
                <div><label className="text-[10px] font-bold text-text-muted dark:text-dark-text-secondary uppercase tracking-widest block mb-1">Cost/Brick (₹)</label><input type="number" value={value} onChange={e => setValue(e.target.value)} className="w-full p-2 bg-white dark:bg-dark-content-area border border-border dark:border-dark-border rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 outline-none transition-all"/></div>
            </div>
             <div className="flex justify-end pt-4 border-t border-border dark:border-dark-border">
                <button onClick={() => { updateOpeningBrickStock(parseInt(quantity) || 0, parseFloat(value) || 0); toast('Saved!', 'success'); }} className="bg-primary text-white font-bold uppercase tracking-widest px-6 py-2.5 rounded-xl hover:bg-primary-hover shadow-md transition-all text-sm">Save</button>
            </div>
        </div>
    );
};

const AppSettingsSection: React.FC<{ appState: AppStateHook; }> = ({ appState }) => {
    const handleBackup = () => { const blob = new Blob([JSON.stringify(appState.state, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `backup-${new Date().toISOString().split('T')[0]}.json`; a.click(); };
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button onClick={handleBackup} className="p-4 text-left border border-border dark:border-dark-border rounded-xl hover:bg-gray-50 dark:hover:bg-dark-border/20 transition-all group">
                    <div className="font-bold text-text-primary dark:text-dark-text-primary group-hover:text-primary transition-colors">Download Backup (JSON)</div>
                    <div className="text-xs text-text-muted dark:text-dark-text-secondary mt-1">Export all your data to a JSON file for safekeeping.</div>
                </button>
            </div>
        </div>
    );
};
