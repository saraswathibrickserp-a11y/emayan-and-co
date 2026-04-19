/**
 * GLOBAL VENDORS HOOK
 * 
 * Manages shared vendor list across all businesses
 * Vendors are stored globally and referenced by all business modules
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { GlobalVendor } from '../types-general';
import { toast } from '../utils/toast';
import { StorageManager } from '../utils/storageManager';

const GLOBAL_VENDORS_KEY = 'global_vendors_v1';
const storageManager = new StorageManager({
    key: GLOBAL_VENDORS_KEY,
    version: 'v1',
    debug: true // Enable debug logging for troubleshooting
});

export interface GlobalVendorsHook {
    vendors: GlobalVendor[];
    addVendor: (vendor: Omit<GlobalVendor, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
    updateVendor: (id: string, updates: Partial<GlobalVendor>) => Promise<void>;
    deleteVendor: (id: string) => Promise<void>;
    getVendorById: (id: string) => GlobalVendor | undefined;
    searchVendors: (query: string) => GlobalVendor[];
    isLoading: boolean;
    error: string | null;
}

const generateId = (): string => `vendor_${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

const getInitialVendors = (): GlobalVendor[] => {
    try {
        const saved = storageManager.load();
        if (saved && Array.isArray(saved)) {
            console.log('[useGlobalVendors] Loaded vendors from localStorage:', saved);
            return saved;
        }
        console.log('[useGlobalVendors] No saved vendors, using empty array');
        return [];
    } catch (e) {
        console.error('[useGlobalVendors] Failed to load global vendors', e);
        return [];
    }
};

export const useGlobalVendors = (): GlobalVendorsHook => {
    const [vendors, setVendors] = useState<GlobalVendor[]>(getInitialVendors);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const saveTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

    // Persist vendors to localStorage
    useEffect(() => {
        // Debounce save to avoid excessive writes
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        
        saveTimeoutRef.current = setTimeout(() => {
            const saved = storageManager.save(vendors);
            if (saved) {
                console.log('[useGlobalVendors] Vendors saved to localStorage successfully');
            } else {
                console.error('[useGlobalVendors] Failed to save vendors to localStorage');
            }
        }, 500);

        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [vendors]);

    const addVendor = useCallback(async (vendor: Omit<GlobalVendor, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            setIsLoading(true);
            setError(null);
            
            // Validate vendor name
            if (!vendor.name || vendor.name.trim() === '') {
                setError('Vendor name is required');
                toast('Vendor name is required', 'error');
                return;
            }
            
            // Check for duplicate vendor names
            const existingVendor = vendors.find(v => v.name.toLowerCase() === vendor.name.toLowerCase());
            if (existingVendor) {
                setError(`Vendor "${vendor.name}" already exists`);
                toast(`Vendor "${vendor.name}" already exists`, 'error');
                return;
            }
            
            const newVendor: GlobalVendor = {
                id: generateId(),
                ...vendor,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            console.log('[useGlobalVendors] Adding vendor:', newVendor);
            setVendors(prev => [...prev, newVendor]);
            console.log('[useGlobalVendors] Vendor added successfully');
            toast(`Vendor "${newVendor.name}" added successfully!`, 'success');
        } catch (err: any) {
            const message = err.message || 'Failed to add vendor';
            setError(message);
            console.error('[useGlobalVendors] Error adding vendor:', err);
            toast(message, 'error');
        } finally {
            setIsLoading(false);
        }
    }, [vendors]);

    const updateVendor = useCallback(async (id: string, updates: Partial<GlobalVendor>) => {
        try {
            setIsLoading(true);
            setError(null);
            
            setVendors(prev => prev.map(v => {
                if (v.id === id) {
                    return {
                        ...v,
                        ...updates,
                        id: v.id, // Keep original ID
                        createdAt: v.createdAt, // Keep original creation date
                        updatedAt: new Date().toISOString()
                    };
                }
                return v;
            }));
            
            toast('Vendor updated successfully!', 'success');
        } catch (err: any) {
            const message = err.message || 'Failed to update vendor';
            setError(message);
            toast(message, 'error');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const deleteVendor = useCallback(async (id: string) => {
        try {
            setIsLoading(true);
            setError(null);
            
            const vendor = vendors.find(v => v.id === id);
            if (!vendor) {
                setError('Vendor not found');
                toast('Vendor not found', 'error');
                return;
            }
            
            setVendors(prev => prev.filter(v => v.id !== id));
            toast(`Vendor "${vendor.name}" deleted successfully!`, 'success');
        } catch (err: any) {
            const message = err.message || 'Failed to delete vendor';
            setError(message);
            toast(message, 'error');
        } finally {
            setIsLoading(false);
        }
    }, [vendors]);

    const getVendorById = useCallback((id: string): GlobalVendor | undefined => {
        return vendors.find(v => v.id === id);
    }, [vendors]);

    const searchVendors = useCallback((query: string): GlobalVendor[] => {
        if (!query || query.trim() === '') return vendors;
        
        const lowerQuery = query.toLowerCase();
        return vendors.filter(v => 
            v.name.toLowerCase().includes(lowerQuery) ||
            v.phone?.includes(lowerQuery) ||
            v.email?.toLowerCase().includes(lowerQuery) ||
            v.address?.toLowerCase().includes(lowerQuery)
        );
    }, [vendors]);

    return {
        vendors,
        addVendor,
        updateVendor,
        deleteVendor,
        getVendorById,
        searchVendors,
        isLoading,
        error
    };
};
