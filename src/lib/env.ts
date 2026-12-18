const e = import.meta.env as Record<string, string | undefined>;
export const SUPABASE_URL = (e.VITE_SUPABASE_URL ?? "").trim();
// Accepts the new "publishable" key name and the older anon name.
export const SUPABASE_KEY = (e.VITE_SUPABASE_PUBLISHABLE_KEY ?? e.VITE_SUPABASE_ANON_KEY ?? "").trim();
export const envOk = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SUPABASE_URL) && SUPABASE_KEY.length > 20;
export const envProblem = !SUPABASE_URL ? "VITE_SUPABASE_URL is missing in this build."
  : !SUPABASE_KEY ? "VITE_SUPABASE_PUBLISHABLE_KEY is missing in this build."
  : !envOk ? "Supabase URL or key looks malformed." : "";
