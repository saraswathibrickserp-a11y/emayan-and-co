import React, { useState } from 'react';

export const DesignTokens: React.FC = () => {
    const [primaryColor, setPrimaryColor] = useState('#FF7A00');
    const [font, setFont] = useState('Inter');

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";
    
    return (
        <div>
            <h3 className="text-lg font-bold mb-4">Design Tokens</h3>
            <div className="space-y-6">
                <div>
                    <label className="text-sm font-medium">Primary Color</label>
                    <div className="flex items-center gap-4">
                        <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} className="w-12 h-10 border-none rounded-md" />
                        <input type="text" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} className={inputClasses} />
                    </div>
                </div>
                <div>
                    <label className="text-sm font-medium">Font Family</label>
                    <select value={font} onChange={e => setFont(e.target.value)} className={inputClasses}>
                        <option value="Inter">Inter (Sans-serif)</option>
                        <option value="Poppins">Poppins (Display)</option>
                        <option value="Roboto Mono">Roboto Mono (Monospace)</option>
                    </select>
                </div>
                 <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-xl space-y-4" style={{ fontFamily: font }}>
                    <h4 className="text-md font-bold">Live Preview</h4>
                    <p className="text-sm">This is how the text will look with the selected font.</p>
                    <div className="flex items-center gap-4">
                        <button className="text-white font-semibold py-2 px-4 rounded-lg text-sm" style={{ backgroundColor: primaryColor }}>
                            Primary Button
                        </button>
                        <p style={{ color: primaryColor }}>This is the primary color.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};