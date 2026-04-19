// src/seed/settings.seed.ts
import { seedCompanyProfile as generatedCompanyProfile, seedCustomExpenseCategories as generatedCustomExpenseCategories, seedDeletedDefaultCategories as generatedDeletedDefaultCategories } from '../../data/seed';
import { INITIAL_APP_STATE } from '../../constants'; // For default settings structure

export const seedCompanyProfile = generatedCompanyProfile;
export const seedCustomExpenseCategories = generatedCustomExpenseCategories;
export const seedDeletedDefaultCategories = generatedDeletedDefaultCategories;

export const seedSettings = {
    companyProfile: seedCompanyProfile,
    openingBrickStock: INITIAL_APP_STATE.settings.openingBrickStock,
    openingBrickValue: INITIAL_APP_STATE.settings.openingBrickValue,
    // Add other settings fields as needed
};
