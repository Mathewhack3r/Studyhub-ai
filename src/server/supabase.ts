import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseInstance: SupabaseClient | null = null;
let hasCheckedEnv = false;

/**
 * Lazy initialization of Supabase client.
 * Returns null if SUPABASE_URL and key are not provided in environment,
 * enabling seamless offline/in-memory fallback without crashing the server.
 */
export function getSupabase(): SupabaseClient | null {
  if (supabaseInstance) {
    return supabaseInstance;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!hasCheckedEnv) {
    hasCheckedEnv = true;
    if (supabaseUrl && supabaseKey) {
      console.log('[Supabase] Initializing connection to PostgreSQL database at:', supabaseUrl);
    } else {
      console.log('[Supabase] SUPABASE_URL / SUPABASE_KEY not configured. Running in resilient local storage / in-memory mode.');
    }
  }

  if (supabaseUrl && supabaseKey) {
    try {
      supabaseInstance = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
      return supabaseInstance;
    } catch (err) {
      console.error('[Supabase] Initialization error:', err);
      return null;
    }
  }

  return null;
}
