import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Player from "../components/Player";
import { useCatalog } from "../lib/useCatalog";
import { TRACKS, btn } from "../data/tracks";

export default function Drill() {
  const nav = useNavigate(); const [params] = useSearchParams(); const cat = useCatalog();
  const [q, setQ] = useState<any[] | null>(null); const [i, setI] = useState(0);
  const back = (() => { const b = params.get("back") ?? "/"; return b.startsWith("/") && !b.startsWith("//") ? b : "/"; })();
  useEffect(() => {
    if (!cat.ready || q) return;
    const id = params.get("id"), cert = params.get("cert"), mode = params.get("mode");
    let list: any[] = [];
    if (id) { const one = cat.scenarios.find(s => String(s.id) === id); if (one) list = [one]; }
    else if (mode === "refresher") list = cat.refresher;
    else if (cert) list = cat.queueFor(cert);
    setQ(list);
  }, [cat.ready, cat.scenarios, cat.refresher, cat.queueFor, params, q]);
  if (!q) return <p role="status" className="p-6">Loading incidents.</p>;
  if (!q.length) return <main className="max-w-xl mx-auto p-6 space-y-3"><h1 className="font-display font-extrabold text-2xl">Nothing to practice here yet.</h1>
    <p>Try another track, or finish a few incidents so the refresher has weak spots to work with.</p><Link className={`${btn} inline-flex items-center bg-white`} to={back}>Back</Link></main>;
  const cur = q[i]; const color = TRACKS.find(t => t.code === cur.cert_code)?.color ?? "#0f1b2d";
  const next = () => (i + 1 < q.length ? setI(i + 1) : nav(back));
  return <main className="min-h-screen">
    <header className="flex items-center gap-3 p-3 border-b-2 border-ink bg-white">
      <button className={`${btn} bg-white`} onClick={() => nav(back)} aria-label="Close session">Close</button>
      <div className="flex-1 flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={q.length} aria-valuenow={i + 1} aria-label="Session progress">
        {q.map((_, k) => <span key={k} className="h-2.5 flex-1 border border-ink" style={{ background: k <= i ? color : "transparent", transition: "background-color .3s" }} />)}</div>
      <span className="text-sm font-bold">{i + 1}/{q.length}</span></header>
    <div key={cur.id} className="rise"><Player s={cur} onNext={next} /></div></main>;
}
