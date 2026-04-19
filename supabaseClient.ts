
import { createClient } from '@supabase/supabase-js';

const getEnv = (key: string) => {
    const val = process.env[key];
    return (val === "undefined" || val === "null" || !val) ? null : val;
};

export const SUPABASE_URL = getEnv("VITE_SUPABASE_URL") || "https://kkynwmdvpwdhlzkjfsha.supabase.co";
export const SUPABASE_ANON_KEY = getEnv("VITE_SUPABASE_ANON_KEY") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtreW53bWR2cHdkaGx6a2pmc2hhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2NjE4ODcsImV4cCI6MjA3OTIzNzg4N30.WwQeT1B6mS0c7MPAT53qVvUz9TNaoDXq31lByV5Aqd0";

// Initialize client
export const supabase = (SUPABASE_URL && SUPABASE_ANON_KEY) 
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) 
    : null;

if (!supabase) {
    console.warn('SUPABASE NOT READY: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing. Application may fail.');
} else {
    console.info('Supabase client successfully initialized.');
}
