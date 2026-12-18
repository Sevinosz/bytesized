import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { sb, flush, syncContent, pullProgress, clearUserData } from "../lib/bytesizedDb";
import { useAuth } from "../lib/auth";
import { resetLocalApp } from "../lib/reset";
import SyncPill, { useSync } from "../components/SyncPill";
import { btn } from "../data/tracks";

const ROLE_TONE = { admin: "bg-red-100 text-red-900 border-red-800", reviewer: "bg-violet-100 text-violet-900 border-violet-800", learner: "bg-sky-100 text-sky-900 border-sky-800" } as const;
const fmt = (ms?: number | string | null) => { if (!ms) return "Unknown"; const d = new Date(typeof ms === "number" ? ms : ms); return isNaN(+d) ? "Unknown" : d.toLocaleString(); };

export default function Account() {
  const nav = useNavigate(); const { user, session, profile, refreshProfile } = useAuth(); const sync = useSync();
  const [name, setName] = useState(profile?.display_name ?? ""); const [msg, setMsg] = useState<{ k: "ok" | "err"; t: string } | null>(null);
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [busy, setBusy] = useState(""); const [confirm, setConfirm] = useState("");
  if (!user) return null; // RequireAuth guards this route
  const role = profile?.role ?? "learner";
  const say = (k: "ok" | "err", t: string) => setMsg({ k, t });
  const saveName = async (e: FormEvent) => { e.preventDefault(); setBusy("name");
    const { error } = await sb.from("profiles").update({ display_name: name.trim().slice(0, 60) || null }).eq("id", user.id); setBusy("");
    if (error) return say("err", error.message); await refreshProfile(); say("ok", "Display name saved."); };
  const syncNow = async () => { setBusy("sync"); try { await syncContent(true); await pullProgress(); await flush(); say("ok", "Sync finished."); } catch (e: any) { say("err", e?.message ?? "Sync failed."); } setBusy(""); };
  const changePw = async (e: FormEvent) => { e.preventDefault(); if (pw.length < 8) return say("err", "Use at least 8 characters."); if (pw !== pw2) return say("err", "Passwords do not match.");
    setBusy("pw"); const { error } = await sb.auth.updateUser({ password: pw }); setBusy(""); if (error) return say("err", error.message); setPw(""); setPw2(""); say("ok", "Password updated."); };
  const signOut = async (wipe: boolean) => { setBusy("out"); try { await flush(); } catch {} if (wipe) await clearUserData().catch(() => {}); await sb.auth.signOut(); nav("/", { replace: true }); };
  const row = (k: string, v: string) => <div className="flex justify-between gap-4 py-2 border-b border-ink/20"><dt className="font-bold">{k}</dt><dd className="text-right break-all">{v}</dd></div>;
  const card = "bg-white border-2 border-ink p-4 space-y-3 rise";
  const inp = "w-full min-h-11 px-3 border-2 border-ink bg-white";
  return <main className="max-w-2xl mx-auto p-4 space-y-4">
    <h1 className="font-display font-extrabold text-3xl">Account</h1>
    {msg && <p role={msg.k === "err" ? "alert" : "status"} className={`border-2 p-3 ${msg.k === "err" ? "border-red-800 bg-red-100 text-red-900" : "border-emerald-800 bg-emerald-100 text-emerald-900"}`}>{msg.t}</p>}
    <section className={card}><div className="flex items-center gap-3 flex-wrap"><h2 className="font-display font-extrabold text-xl flex-1">Profile</h2><span className={`border-2 px-3 py-1 text-sm font-bold ${ROLE_TONE[role]}`}>{role}</span></div>
      <dl>{row("Email", user.email ?? "Unknown")}{row("Email confirmed", user.email_confirmed_at ? fmt(user.email_confirmed_at) : "Not yet")}{row("Sign-in method", String(user.app_metadata?.provider ?? "email"))}{row("Session expires", fmt(session?.expires_at ? session.expires_at * 1000 : null))}{row("Member since", fmt(profile?.created_at ?? user.created_at))}</dl>
      <form onSubmit={saveName} className="flex gap-2 items-end flex-wrap"><div className="flex-1 min-w-48"><label htmlFor="dn" className="block font-bold text-sm mb-1">Display name</label>
        <input id="dn" className={inp} value={name} maxLength={60} onChange={e => setName(e.target.value)} /></div>
        <button disabled={busy === "name"} className={`${btn} bg-ink text-white disabled:opacity-60`}>{busy === "name" ? "Saving" : "Save"}</button></form></section>
    <section className={card} style={{ animationDelay: "60ms" }}><h2 className="font-display font-extrabold text-xl">Sync</h2><SyncPill s={sync} />
      <dl>{row("Waiting to upload", String(sync.pending))}{row("Last sync", fmt(sync.lastSync))}{sync.error ? row("Last error", sync.error) : null}</dl>
      <button disabled={busy === "sync"} onClick={syncNow} className={`${btn} bg-white disabled:opacity-60`}>{busy === "sync" ? "Syncing" : "Sync now"}</button></section>
    <section className={card} style={{ animationDelay: "120ms" }}><h2 className="font-display font-extrabold text-xl">Change password</h2>
      <form onSubmit={changePw} className="space-y-2"><label htmlFor="p1" className="block font-bold text-sm">New password</label><input id="p1" type="password" autoComplete="new-password" className={inp} value={pw} onChange={e => setPw(e.target.value)} />
        <label htmlFor="p2" className="block font-bold text-sm">Confirm new password</label><input id="p2" type="password" autoComplete="new-password" className={inp} value={pw2} onChange={e => setPw2(e.target.value)} />
        <button disabled={busy === "pw"} className={`${btn} bg-white disabled:opacity-60`}>{busy === "pw" ? "Updating" : "Update password"}</button></form></section>
    <section className={card} style={{ animationDelay: "180ms" }}><h2 className="font-display font-extrabold text-xl">This device</h2>
      <p className="text-sm">Clearing the cache removes downloaded scenarios, saved progress and any changes not yet uploaded, then reloads the app.</p>
      {confirm === "cache" ? <div className="space-y-2"><p role="alert" className="font-bold">{sync.pending ? `${sync.pending} changes have not synced and will be lost. ` : ""}Clear everything on this device?</p>
        <div className="flex gap-2"><button className={`${btn} bg-red-800 text-white`} onClick={resetLocalApp}>Yes, clear and reload</button><button className={`${btn} bg-white`} onClick={() => setConfirm("")}>Cancel</button></div></div>
        : <button className={`${btn} bg-white`} onClick={() => setConfirm("cache")}>Clear local cache and reload</button>}</section>
    <section className={card} style={{ animationDelay: "240ms" }}><h2 className="font-display font-extrabold text-xl">Sign out</h2>
      <p className="text-sm">Unsynced changes are uploaded first when you are online. On a shared device, also remove your data from it.</p>
      <div className="flex gap-2 flex-wrap"><button disabled={busy === "out"} className={`${btn} bg-ink text-white disabled:opacity-60`} onClick={() => signOut(false)}>Sign out</button>
        <button disabled={busy === "out"} className={`${btn} bg-white disabled:opacity-60`} onClick={() => signOut(true)}>Sign out and clear my data here</button></div>
      <p className="text-sm">To delete your account entirely, contact the project admin. It cannot be done safely from the browser.</p></section>
  </main>;
}
