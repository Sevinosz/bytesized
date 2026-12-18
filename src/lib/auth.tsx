import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { sb, flush, pullProgress, clearUserData } from "./bytesizedDb";
import { envOk } from "./env";

export type Profile = { id: string; display_name: string | null; role: "learner" | "reviewer" | "admin"; created_at?: string };
type Ctx = { ready: boolean; session: Session | null; user: User | null; profile: Profile | null; refreshProfile: () => Promise<void> };
const AuthCtx = createContext<Ctx>({ ready: false, session: null, user: null, profile: null, refreshProfile: async () => {} });
export const useAuth = () => useContext(AuthCtx);

/** After sign-in: if a different account used this device last, wipe its local data; then pull and push. */
async function adopt(uid: string) {
  try { const prev = localStorage.getItem("bs:uid"); if (prev && prev !== uid) await clearUserData(); localStorage.setItem("bs:uid", uid); } catch {}
  await pullProgress(); await flush();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null); const [profile, setProfile] = useState<Profile | null>(null); const [ready, setReady] = useState(!envOk);
  useEffect(() => {
    if (!envOk) return;
    let on = true;
    sb.auth.getSession().then(({ data }) => { if (on) setSession(data.session); }).catch(() => {}).finally(() => { if (on) setReady(true); });
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_IN" && s) setTimeout(() => { adopt(s.user.id); }, 0); // never await Supabase calls inside this callback
    });
    return () => { on = false; data.subscription.unsubscribe(); };
  }, []);
  const uid = session?.user.id;
  const refreshProfile = useCallback(async () => {
    if (!uid) return setProfile(null);
    try { const { data } = await sb.from("profiles").select("id,display_name,role,created_at").eq("id", uid).maybeSingle(); setProfile((data as Profile) ?? null); } catch { /* offline: keep last profile */ }
  }, [uid]);
  useEffect(() => { refreshProfile(); }, [refreshProfile]);
  const value = useMemo(() => ({ ready, session, user: session?.user ?? null, profile, refreshProfile }), [ready, session, profile, refreshProfile]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth(); const loc = useLocation();
  if (!ready) return <p role="status" className="p-6">Checking your session.</p>;
  if (!user) return <Navigate to="/auth" state={{ from: loc }} replace />;
  return <>{children}</>;
}
