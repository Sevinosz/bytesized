import { Link, useNavigate } from "react-router-dom";
import { useCatalog } from "../lib/useCatalog";
import { useAuth } from "../lib/auth";
import { TRACKS } from "../data/tracks";

export default function Home() {
  const nav = useNavigate(); const cat = useCatalog(); const { user } = useAuth();
  const go = (qs: string) => nav(`/drill?${qs}`);
  return <main className="max-w-4xl mx-auto p-4 space-y-6">
    <section className="rise"><h1 className="font-display font-extrabold text-4xl leading-tight max-w-xl">Triage one incident in three minutes.</h1>
      <p className="mt-2 max-w-prose">Short, human-reviewed scenarios built on public exam outlines and standards. No exam dumps and no leaderboards.</p></section>
    <button disabled={!cat.refresher.length} onClick={() => go("mode=refresher")} style={{ animationDelay: "60ms" }}
      className="rise w-full text-left border-2 border-ink bg-white p-4 flex items-center gap-4 border-l-[14px] border-l-yellow-300 disabled:opacity-60 hover:bg-yellow-50">
      <span className="flex-1"><span className="font-display font-extrabold text-xl block">2-minute refresher</span>
        <span className="text-sm">{cat.refresher.length ? `${cat.refresher.length} incidents from your ${cat.weak || "due"} weakest spots` : "Finish a few incidents and your weak spots will show up here."}</span></span>
      <span className="font-bold">Start</span></button>
    <ul className="grid md:grid-cols-2 gap-4">{TRACKS.map((t, n) => { const st = cat.stats[t.code]; const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      return <li key={t.code} className="rise" style={{ animationDelay: `${120 + n * 60}ms` }}>
        <button onClick={() => go(`cert=${encodeURIComponent(t.code)}`)} className="w-full text-left bg-white border-2 border-ink hover:-translate-y-0.5 transition-transform">
          <span className="flex items-end justify-between p-4 text-white" style={{ background: t.color }}>
            <span className="font-display font-extrabold text-4xl">{t.code}</span>
            {st.due > 0 && <span className="bg-white text-ink text-sm font-bold px-2 py-1 border-2 border-ink">{st.due} due</span>}</span>
          <span className="block p-4"><span className="font-bold block">{t.name}</span><span className="text-sm block mt-1">{t.blurb}</span>
            <span className="mt-3 block h-2.5 border border-ink" aria-hidden><span className="block h-full sweep" style={{ width: `${pct}%`, background: t.color }} /></span>
            <span className="text-sm mt-1 block">{st.done} of {st.total} practiced</span></span></button></li>; })}</ul>
    {!user && <p className="border-t-2 border-ink pt-4">Practicing as a guest. Progress stays on this device. <Link className="underline font-bold" to="/auth">Sign in or create an account</Link> to sync it.</p>}
  </main>;
}
