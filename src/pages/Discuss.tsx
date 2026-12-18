import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { sb } from "../lib/bytesizedDb";
import { envOk } from "../lib/env";

const CERTS = ["CC", "SEC+", "CYSA+", "PT+"] as const;
const DOMAINS = ["General", "Threats and attacks", "Access control", "Logs and monitoring", "Incident response", "Testing and scope"];
type Post = { id: string; cert_code: string; domain: string | null; body: string; created_at: string };
const ago = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

export default function Discuss() {
  const [cert, setCert] = useState<string>("CC"); const [domain, setDomain] = useState("All"); const [posts, setPosts] = useState<Post[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null); const [body, setBody] = useState(""); const [postDomain, setPostDomain] = useState(DOMAINS[0]);
  const [loading, setLoading] = useState(true); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => { if (!envOk) return setSignedIn(false); sb.auth.getSession().then(({ data }) => setSignedIn(!!data.session)).catch(() => setSignedIn(false)); }, []);
  const load = useCallback(async () => {
    if (!envOk) { setLoading(false); return; }
    setLoading(true); setErr("");
    try {
      let q = sb.from("domain_discussions").select("id,cert_code,domain,body,created_at").eq("cert_code", cert).order("created_at", { ascending: false }).limit(50);
      if (domain !== "All") q = q.eq("domain", domain);
      const { data, error } = await q; if (error) throw error; setPosts((data ?? []) as Post[]);
    } catch (e: any) { setErr(e?.message ?? "Could not load discussions."); setPosts([]); } finally { setLoading(false); }
  }, [cert, domain]);
  useEffect(() => { load(); }, [load]);

  const post = async () => {
    const text = body.trim(); if (text.length < 3 || busy) return; setBusy(true); setErr("");
    const { error } = await sb.from("domain_discussions").insert({ cert_code: cert, domain: postDomain, body: text.slice(0, 1000) });
    setBusy(false); if (error) return setErr(error.message); setBody(""); load();
  };
  const chip = (on: boolean) => `min-h-11 px-3 border-2 border-ink font-bold ${on ? "bg-yellow-300" : "bg-white"}`;

  return <main className="min-h-screen"><div className="max-w-2xl mx-auto p-4 space-y-4">
    <Link to="/" className="underline min-h-11 inline-flex items-center">Back to practice</Link>
    <h1 className="font-display font-extrabold text-3xl">Domain discussions</h1>
    <p className="border-l-8 border-yellow-300 bg-white p-3 text-sm">Talk through concepts, tools and mistakes. Do not post real exam questions or answers.</p>
    <div className="flex gap-2 flex-wrap" role="group" aria-label="Certification">{CERTS.map(c => <button key={c} aria-pressed={c === cert} className={chip(c === cert)} onClick={() => setCert(c)}>{c}</button>)}</div>
    <label className="block text-sm font-bold">Domain filter
      <select className="mt-1 block min-h-11 border-2 border-ink bg-white px-2" value={domain} onChange={e => setDomain(e.target.value)}><option>All</option>{DOMAINS.map(d => <option key={d}>{d}</option>)}</select></label>
    {signedIn ? <div className="space-y-2 bg-white border-2 border-ink p-3">
      <label className="block text-sm font-bold">Topic<select className="mt-1 block min-h-11 border-2 border-ink px-2 font-normal" value={postDomain} onChange={e => setPostDomain(e.target.value)}>{DOMAINS.map(d => <option key={d}>{d}</option>)}</select></label>
      <label className="block text-sm font-bold">Your post<textarea className="mt-1 w-full min-h-24 border-2 border-ink p-2 font-normal" maxLength={1000} value={body} onChange={e => setBody(e.target.value)} /></label>
      <div className="flex items-center gap-3"><button disabled={busy || body.trim().length < 3} className="min-h-11 px-4 bg-ink text-white font-bold disabled:opacity-50" onClick={post}>{busy ? "Posting" : "Post"}</button><span className="text-sm">{body.length}/1000</span></div></div>
      : <p className="bg-white border-2 border-ink p-3">{signedIn === null ? "Checking sign-in." : "Sign in from the home page to read and post. Discussions need an account so posts can be moderated."}</p>}
    {err && <p role="alert" className="border-2 border-red-800 bg-red-100 text-red-900 p-3">{err} <button className="underline" onClick={load}>Try again</button></p>}
    {loading ? <p role="status">Loading posts.</p> : signedIn && !err && !posts.length ? <p>No posts in {cert} yet. Start the first thread.</p> : null}
    <ul className="space-y-3">{posts.map(p => <li key={p.id} className="bg-white border-2 border-ink p-3 rise">
      <p className="text-sm font-bold">{p.domain ?? "General"} <span className="font-normal">{ago(p.created_at)}</span></p><p className="mt-1 whitespace-pre-wrap break-words">{p.body}</p></li>)}</ul>
  </div></main>;
}
