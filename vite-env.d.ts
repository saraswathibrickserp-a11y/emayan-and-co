
/* FIX: Removed problematic vite/client reference that was causing "Cannot find type definition" errors.
   Manually defined ImportMeta interfaces to maintain compatibility with environment variable usage. */

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}