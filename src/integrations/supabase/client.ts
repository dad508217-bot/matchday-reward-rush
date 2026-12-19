import { createClient } from "@supabase/supabase-js";

// These are the owner's public project URL and publishable browser key. The
// service-role key must never be shipped to the browser.
const SUPABASE_URL = "https://ceeckjvngiinbgdfsows.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_WeqUxgJvb5qVMKFf2fKKqA_DUknl56V";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
