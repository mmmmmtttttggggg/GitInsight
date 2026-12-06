import { createClient } from '@supabase/supabase-js'

// Create one Supabase client instance, reused across the whole app.
// This is the SDK — it wraps all Supabase API calls so you write
// supabase.auth.signInWithPassword() instead of raw HTTP requests.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)