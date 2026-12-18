import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCatalog } from "../lib/useCatalog";
import { useAuth } from "../lib/auth";
import { TRACKS, KIND_LABEL, btn } from "../data/tracks";

const saved = () => { try { const c = localStorage.getItem("bs:cert"); return TRACKS.some(t => t.code === c) ? (c as string) : "CC"; } catch { return "CC"; } };

export default function Menu() {
  const nav = useNavigate(); const cat = useCatalog(); const { user, profile } = useAuth();
  const [cert, setCert] = useState(saved);
  const pick = (c: string) => { setCert(c); try { localStorage.setItem("bs:cert", c); } catch {} };
  const t = TRACKS.find(x => x.code === cert)!; const st = cat.stats[cert]; const today = cat.daily(cert);
  const staff = profile?.role === "admin" || profile?.role === "reviewer";
  const links: [string, string, string][] = [["/", "Practice", "All four tracks and your progress"], ["/discuss", "Discuss", "Talk through domains with other learners"],
    user ? ["/account", "Account", "Profile, sync and device data"] : ["/auth", "Sign in", "Create an account to sync progress"]];
  if (staff) links.push(["/admin", "Content Studio", "Review, publish and archive scenarios"]);
  return <main className="max-w-4xl mx-auto p-4 space-y-6">
    <section className="rise"><h1 className="font-display font-extrabold text-4xl leading-tight">{profile?.display_name ? `Welcome back, ${profile.display_name}.` : "Pick a track. Take one incident."}</h1>
      <p className="mt-2">{st.due ? `${st.due} ${cert} incidents are due for review.` : "Three minutes a day beats a weekend cram."}</p></section>
    <div role="group" aria-label="Certification track" className="grid grid-cols-2 sm:grid-cols-4 gap-2">{TRACKS.map(x =>
      <button key={x.code} aria-pressed={x.code === cert} onClick={() => pick(x.code)} className="min-h-14 border-2 border-ink font-display font-extrabold text-xl transition-colors"
        style={x.code === cert ? { background: x.color, color: "#fff" } : { background: "#fff" }}>{x.code}</button>)}</div>
    <div key={cert} className="grid md:grid-cols-5 gap-4 rise">
      <section className="md:col-span-3 bg-white border-2 border-ink" aria-label="Today's incident">
        <div className="p-4 text-white" style={{ background: t.color }}><p className="font-bold">Today, 3 minutes</p><p className="text-sm">{t.name}</p></div>
        {today ? <div className="p-4 space-y-3"><h2 className="font-display font-extrabold text-2xl">{today.title}</h2>
          <p className="text-sm font-bold">{KIND_LABEL[today.kind] ?? today.kind}</p><p>{String(today.payload?.prompt ?? "")}</p>
          <button className={`${btn} text-white bg-ink`} onClick={() => nav(`/drill?id=${encodeURIComponent(today.id)}&back=%2Fmenu`)}>Start today's incident</button></div>
          : <p className="p-4">No incidents in this track yet. Sync once while online to download the pack.</p>}</section>
      <div className="md:col-span-2 space-y-4">
        <button disabled={!cat.refresher.length} onClick={() => nav("/drill?mode=refresher&back=%2Fmenu")} className="w-full text-left bg-white border-2 border-ink border-l-[14px] border-l-yellow-300 p-4 disabled:opacity-60 hover:bg-yellow-50">
          <span className="font-display font-extrabold text-xl block">2-minute refresher</span>
          <span className="text-sm">{cat.refresher.length ? `${cat.refresher.length} incidents from your weak spots` : "Weak spots appear after a few incidents."}</span></button>
        <button onClick={() => nav(`/drill?cert=${encodeURIComponent(cert)}&back=%2Fmenu`)} className="w-full text-left bg-white border-2 border-ink p-4 hover:bg-yellow-50">
          <span className="font-display font-extrabold text-xl block">Drill {cert}</span><span className="text-sm">{st.done} of {st.total} practiced</span></button></div></div>
    <ul className="grid sm:grid-cols-2 gap-3">{links.map(([to, name, desc], n) => <li key={to} className="rise" style={{ animationDelay: `${n * 50}ms` }}>
      <Link to={to} className="block min-h-11 bg-white border-2 border-ink p-4 hover:-translate-y-0.5 transition-transform"><span className="font-bold block">{name}</span><span className="text-sm">{desc}</span></Link></li>)}</ul>
  </main>;
}
