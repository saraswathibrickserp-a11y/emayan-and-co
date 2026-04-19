/**
 * Supabase Helper Utilities
 * Provides a guaranteed non-null client accessor and common DB patterns
 */
import { supabase } from '../supabaseClient';

/** Get the Supabase client or throw if not initialized */
export function db() {
    if (!supabase) throw new Error('Supabase client not initialized. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    return supabase;
}

/** Throw on Supabase error */
export function throwOnError(error: any, context: string) {
    if (error) {
        console.error(`[Supabase] ${context}:`, error);
        throw new Error(error.message || `Database error: ${context}`);
    }
}
