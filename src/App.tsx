import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Player from "./components/Player";
import Admin from "./pages/Admin";
import Discuss from "./pages/Discuss";
import { syncContent, pullProgress, flush, onSync, getScenarios, getProgress, getMisc, sb, SyncState } from "./lib/bytesizedDb";
import { buildRefresher, isDue, weight, type Progress, type Miscon } from "./lib/srs";
import { SEED_SCENARIOS } from "./data/seedScenarios";
import { envOk, envProblem } from "./lib/env";

const TRACKS = [
  { code: "CC", name: "ISC2 Certified in Cybersecurity", blurb: "Access control, incident response, security principles.", color: "#0e7c86" },
  { code: "SEC+", name: "CompTIA Security+", blurb: "Threats, controls, architecture and operations.", color: "#3b4cca" },
  { code: "CYSA+", name: "CompTIA CySA+", blurb: "Log triage, detection and analysis.", color: "#a15c00" },
  { code: "PT+", name: "CompTIA PenTest+", blurb: "Recon and testing inside the rules of engagement.", color: "#b4236b" },
] as const;
const btn = "min-h-11 px-4 border-2 border-ink font-bold";

function Pill({ s }: { s: SyncState }) {
  const syncing = s.status === "syncing", bad = s.status === "error", off = s.status === "offline";
  const label = bad ? "Sync issue. Using saved content" : off ? `Offline${s.pending ? `, ${s.pending} saved` : ""}` : syncing ? "Syncing"
    : s.signedOut && s.pending ? `${s.pending} saved here. Sign in to sync` : s.pending ? `${s.pending} waiting to sync` : "Up to date";
  const tone = bad ? "bg-red-100 text-red-900 border-red-800" : off ? "bg-amber-100 text-amber-900 border-amber-800" : syncing ? "bg-sky-100 text-sky-900 border-sky-800" : "bg-emerald-100 text-emerald-900 border-emerald-800";
  return <div className="flex items-center gap-2 flex-wrap">
    <span role="status" title={s.error} className={`inline-flex items-center gap-2 border-2 px-3 py-1 text-sm font-bold ${tone}`}>
      <span aria-hidden className={`size-2.5 rounded-full bg-current ${syncing ? "animate-pulse" : ""}`} />{label}</span>
    {(bad || (s.pending > 0 && !s.signedOut && !syncing)) && <button className={`${btn} text-sm bg-white`} onClick={flush}>Retry sync</button>}
  </div>;
}

function AuthBar() {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null); const [role, setRole] = useState<string | null>(null);
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!envOk) return;
    sb.auth.getSession().then(({ data }) => { const u = data.session?.user; setUser(u ? { id: u.id, email: u.email ?? "" } : null); }).catch(() => {});
    const { data } = sb.auth.onAuthStateChange((_e, s) => { const u = s?.user; setUser(u ? { id: u.id, email: u.email ?? "" } : null); if (u) { flush(); pullProgress(); } });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (!user) return setRole(null); sb.from("profiles").select("role").eq("id", user.id).maybeSingle().then(({ data }) => setRole(data?.role ?? null)); }, [user]);
  if (!envOk) return <p className="text-sm">Sign-in is unavailable until Supabase is configured.</p>;
  if (user) return <div className="flex items-center gap-3 flex-wrap text-sm"><span>{user.email}</span>
    <Link className="underline min-h-11 inline-flex items-center" to="/discuss">Discussions</Link>
    {(role === "admin" || role === "reviewer") && <Link className="underline min-h-11 inline-flex items-center" to="/admin">Content Studio</Link>}
    <button className="underline min-h-11" onClick={() => sb.auth.signOut()}>Sign out</button></div>;
  return <form className="flex gap-2 flex-wrap items-center" onSubmit={async e => { e.preventDefault(); const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin } }); setMsg(error ? error.message : "Check your email for the sign-in link."); }}>
    <label className="sr-only" htmlFor="em">Email</label>
    <input id="em" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="min-h-11 px-3 border-2 border-ink bg-white" />
    <button className={`${btn} bg-white`}>Email me a link</button>{msg && <span role="status" className="text-sm">{msg}</span>}</form>;
}

function Home() {
  const [sc, setSc] = useState<any[]>([]); const [prog, setProg] = useState<Progress[]>([]); const [mis, setMis] = useState<Miscon[]>([]);
  const [sync, setSync] = useState<SyncState>({ status: "idle", pending: 0 }); const [q, setQ] = useState<any[]>([]); const [i, setI] = useState(0);
  useEffect(() => { const off = onSync(setSync); return () => { off(); }; }, []);
  const load = useCallback(async () => {
    const [s, p, m] = await Promise.all([getScenarios().catch(() => []), getProgress().catch(() => []), getMisc().catch(() => [])]);
    setSc(s); setProg(p); setMis(m);
  }, []);
  useEffect(() => { let on = true; (async () => { await load(); try { await syncContent(); await pullProgress(); await flush(); } catch {} if (on) await load(); })(); return () => { on = false; }; }, [load]);

  const scenarios = useMemo(() => { const have = new Set(sc.map(s => `${s.cert_code}:${s.slug}`)); return [...sc, ...SEED_SCENARIOS.filter(s => !have.has(`${s.cert_code}:${s.slug}`))]; }, [sc]);
  const stats = useMemo(() => Object.fromEntries(TRACKS.map(t => {
    const list = scenarios.filter(s => s.cert_code === t.code); const ids = new Set(list.map(s => s.id)); const mine = prog.filter(p => ids.has(p.scenario_id));
    return [t.code, { total: list.length, done: mine.filter(p => p.correct > 0).length, due: mine.filter(p => isDue(p)).length }];
  })), [scenarios, prog]);
  const weak = useMemo(() => mis.filter(m => weight(m) >= 0.5).length, [mis]);
  const refresher = useMemo(() => buildRefresher(scenarios, mis, prog), [scenarios, mis, prog]);
  const start = (list: any[]) => { if (!list.length) return; setQ(list); setI(0); };
  const track = (code: string) => { const rank = (s: any) => { const p = prog.find(x => x.scenario_id === s.id); return !p ? 1 : isDue(p) ? 0 : 2; };
    start(scenarios.filter(s => s.cert_code === code).sort((a, b) => rank(a) - rank(b))); };
  const finish = () => { setQ([]); load(); };

  const cur = q[i]; const color = TRACKS.find(t => t.code === cur?.cert_code)?.color ?? "#0f1b2d";
  if (cur) return <main className="min-h-screen">
    <header className="flex items-center gap-3 p-3 border-b-2 border-ink bg-white">
      <button className={`${btn} bg-white`} onClick={finish} aria-label="Close session">Close</button>
      <div className="flex-1 flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={q.length} aria-valuenow={i + 1} aria-label="Session progress">
        {q.map((_, k) => <span key={k} className="h-2.5 flex-1 border border-ink" style={{ background: k <= i ? color : "transparent", transition: "background-color .3s" }} />)}</div>
      <span className="text-sm font-bold">{i + 1}/{q.length}</span></header>
    <div key={cur.id} className="rise"><Player s={cur} onNext={() => (i + 1 < q.length ? setI(i + 1) : finish())} /></div></main>;

  return <main className="min-h-screen">
    <header className="border-b-2 border-ink bg-white"><div className="max-w-4xl mx-auto p-4 flex items-center gap-4 flex-wrap">
      <h1 className="font-display font-extrabold text-3xl flex-1">ByteSized</h1><Pill s={sync} /></div></header>
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      {!envOk && <p role="alert" className="border-2 border-amber-800 bg-amber-100 text-amber-950 p-3 rounded-sm">{envProblem} Showing built-in sample incidents. Add the Supabase variables in Vercel and redeploy.</p>}
      <section className="rise"><h2 className="font-display font-extrabold text-4xl leading-tight max-w-xl">Triage one incident in three minutes.</h2>
        <p className="mt-2 max-w-prose">Short, human-reviewed scenarios built on public exam outlines and standards. No exam dumps and no leaderboards.</p></section>
      <button disabled={!refresher.length} onClick={() => start(refresher)} style={{ animationDelay: "60ms" }}
        className="rise w-full text-left border-2 border-ink bg-white p-4 flex items-center gap-4 border-l-[14px] border-l-yellow-300 disabled:opacity-60 hover:bg-yellow-50">
        <span className="flex-1"><span className="font-display font-extrabold text-xl block">2-minute refresher</span>
          <span className="text-sm">{refresher.length ? `${refresher.length} incidents from your ${weak || "due"} weakest spots` : "Finish a few incidents and your weak spots will show up here."}</span></span>
        <span className="font-bold">Start</span></button>
      <ul className="grid md:grid-cols-2 gap-4">{TRACKS.map((t, n) => { const st = stats[t.code]; const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
        return <li key={t.code} className="rise" style={{ animationDelay: `${120 + n * 60}ms` }}>
          <button onClick={() => track(t.code)} className="w-full text-left bg-white border-2 border-ink hover:-translate-y-0.5 transition-transform">
            <span className="flex items-end justify-between p-4 text-white" style={{ background: t.color }}>
              <span className="font-display font-extrabold text-4xl">{t.code}</span>
              {st.due > 0 && <span className="bg-white text-ink text-sm font-bold px-2 py-1 border-2 border-ink">{st.due} due</span>}</span>
            <span className="block p-4"><span className="font-bold block">{t.name}</span><span className="text-sm block mt-1">{t.blurb}</span>
              <span className="mt-3 block h-2.5 border border-ink" aria-hidden><span className="block h-full sweep" style={{ width: `${pct}%`, background: t.color }} /></span>
              <span className="text-sm mt-1 block">{st.done} of {st.total} practiced</span></span></button></li>; })}</ul>
      <footer className="border-t-2 border-ink pt-4"><AuthBar /></footer>
    </div></main>;
}
export default function App() { return <BrowserRouter><Routes><Route path="/" element={<Home />} /><Route path="/discuss" element={<Discuss />} /><Route path="/admin" element={<Admin />} /></Routes></BrowserRouter>; }
