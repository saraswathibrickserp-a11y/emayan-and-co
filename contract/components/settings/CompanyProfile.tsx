import React from 'react';

export const CompanyProfile: React.FC = () => {
    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";
    
    return (
        <div>
            <h3 className="text-lg font-bold mb-4">Company Profile</h3>
            <div className="space-y-4">
                <div>
                    <label className="text-sm font-medium">Company Name</label>
                    <input type="text" defaultValue="M/s Gov Contracts Pvt. Ltd." className={inputClasses} />
                </div>
                <div>
                    <label className="text-sm font-medium">Address</label>
                    <textarea defaultValue="123, Govt. Building, New Delhi, India" rows={3} className={inputClasses} />
                </div>
                <div>
                    <label className="text-sm font-medium">Fiscal Year Start</label>
                    <input type="date" defaultValue="2024-04-01" className={inputClasses} />
                </div>
            </div>
        </div>
    );
};
