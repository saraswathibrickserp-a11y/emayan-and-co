/**
 * GLOBAL VENDORS HOOK - Supabase Integration
 * 
 * Manages shared vendor list across all businesses via Supabase.
 * Database is the ONLY source of truth — no localStorage.
 */

import { useState, useEffect, useCallback } from 'react';
import { GlobalVendor } from '../types-general';
import { toast } from '../utils/toast';
import { db } from '../utils/supabaseHelpers';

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

function mapRow(v: any): GlobalVendor {
    return {
        id: v.id,
        name: v.vendor_name,
        contactPerson: v.contact_person || undefined,
        phone: v.phone_number || undefined,
        email: v.email || undefined,
        address: v.address || undefined,
        paymentTerms: v.payment_terms || undefined,
        openingBalance: Number(v.opening_balance || 0) || undefined,
        createdAt: v.created_at,
        updatedAt: v.updated_at || v.created_at,
    };
}

export const useGlobalVendors = (): GlobalVendorsHook => {
    const [vendors, setVendors] = useState<GlobalVendor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Load vendors from Supabase on mount
    useEffect(() => {
        (async () => {
            try {
                setIsLoading(true);
                const { data, error: err } = await db().from('vendors').select('*').order('vendor_name');
                if (err) throw err;
                setVendors((data || []).map(mapRow));
            } catch (e: any) {
                console.error('[useGlobalVendors] Failed to load vendors:', e);
                setError(e.message || 'Failed to load vendors');
            } finally {
                setIsLoading(false);
            }
        })();
    }, []);

    const addVendor = useCallback(async (vendor: Omit<GlobalVendor, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            setIsLoading(true);
            setError(null);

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

            const { data, error: err } = await db().from('vendors').insert({
                vendor_name: vendor.name,
                contact_person: vendor.contactPerson || null,
                phone_number: vendor.phone || null,
                email: vendor.email || null,
                address: vendor.address || null,
                payment_terms: vendor.paymentTerms || null,
                opening_balance: vendor.openingBalance || 0,
            }).select().single();
            if (err) throw err;

            setVendors(prev => [...prev, mapRow(data)]);
            toast(`Vendor "${vendor.name}" added successfully!`, 'success');
        } catch (err: any) {
            const message = err.message || 'Failed to add vendor';
            setError(message);
            toast(message, 'error');
        } finally {
            setIsLoading(false);
        }
    }, [vendors]);

    const updateVendor = useCallback(async (id: string, updates: Partial<GlobalVendor>) => {
        try {
            setIsLoading(true);
            setError(null);

            const dbUpdates: any = {};
            if (updates.name !== undefined) dbUpdates.vendor_name = updates.name;
            if (updates.contactPerson !== undefined) dbUpdates.contact_person = updates.contactPerson || null;
            if (updates.phone !== undefined) dbUpdates.phone_number = updates.phone || null;
            if (updates.email !== undefined) dbUpdates.email = updates.email || null;
            if (updates.address !== undefined) dbUpdates.address = updates.address || null;
            if (updates.paymentTerms !== undefined) dbUpdates.payment_terms = updates.paymentTerms || null;
            if (updates.openingBalance !== undefined) dbUpdates.opening_balance = updates.openingBalance || 0;

            const { error: err } = await db().from('vendors').update(dbUpdates).eq('id', id);
            if (err) throw err;

            setVendors(prev => prev.map(v => v.id === id ? { ...v, ...updates, id: v.id, createdAt: v.createdAt, updatedAt: new Date().toISOString() } : v));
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

            const { error: err } = await db().from('vendors').delete().eq('id', id);
            if (err) throw err;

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
        error,
    };
};
