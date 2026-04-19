import React, { Suspense } from 'react';
import { Spinner } from './Spinner';
import { GovAppStateHook } from '../contract/types';

// Lazy load the GovSiteApp to improve performance
const GovSiteApp = React.lazy(() => 
    import('../contract/index').then(mod => ({ default: mod.GovSiteApp }))
        .catch(err => {
            console.error('Failed to load Contract App:', err);
            return { default: () => <ErrorFallback /> };
        })
);

const ErrorFallback = () => (
    <div className="flex items-center justify-center h-full w-full bg-background dark:bg-dark-background">
        <div className="text-center">
            <h2 className="text-xl font-semibold text-red-600 mb-2">⚠️ Cannot Load Contract ERP</h2>
            <p className="text-text-secondary dark:text-dark-text-inactive">Please refresh the page and try again.</p>
        </div>
    </div>
);

interface ContractAppWrapperProps {
    theme?: 'light' | 'dark';
    toggleTheme?: () => void;
    onBack?: () => void;
    appState?: GovAppStateHook;
}

export const ContractAppWrapper: React.FC<ContractAppWrapperProps> = ({ theme = 'light', toggleTheme = () => {}, onBack, appState }) => {
    return (
        <div className="contract-erp-container h-full w-full overflow-hidden">
            <Suspense fallback={<Spinner />}>
                <div className="bg-gov-surface dark:bg-gov-black text-gov-black dark:text-white h-full w-full">
                    <GovSiteApp theme={theme} toggleTheme={toggleTheme} onBack={onBack} externalAppState={appState} />
                </div>
            </Suspense>
        </div>
    );
};
