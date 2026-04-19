import React from 'react';
import { GovSiteAppProps } from './contract/index';

export type ContractPage = 'Contracts' | 'Projects' | 'Vendors' | 'Dashboard' | 'Reports';

export interface ContractNavItem {
    name: ContractPage;
    icon: React.ComponentType<{ className?: string }>;
}

export interface ContractAppState {
    isReady: boolean;
    theme?: string;
}

// Re-export Contract types for compatibility
export type { GovSiteAppProps } from './contract/index';
