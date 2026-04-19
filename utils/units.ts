
export const UNIT_CONVERSIONS = {
    'Unit': 1,
    'Tonne': 1000,
    'Bags': 50
};

export const getDefaultUnit = (materialName: string): 'Unit' | 'Tonne' | 'Bags' => {
    const lower = materialName.toLowerCase();
    if (lower.includes('cement')) return 'Bags';
    if (lower.includes('dust') || lower.includes('m sand') || lower.includes('msand') || lower.includes('m.sand')) return 'Unit';
    if (lower.includes('ash')) return 'Tonne';
    return 'Unit';
};
