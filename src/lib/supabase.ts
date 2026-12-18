import { createClient } from "@supabase/supabase-js";
import { envOk, SUPABASE_URL, SUPABASE_KEY } from "./env";
// createClient throws on empty values, which used to white-screen the whole app at import time.
export const sb = createClient(envOk ? SUPABASE_URL : "https://not-configured.supabase.co", envOk ? SUPABASE_KEY : "not-configured");
