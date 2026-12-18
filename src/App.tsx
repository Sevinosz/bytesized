import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Player from "./components/Player";
import Admin from "./pages/Admin";
import { syncContent, pullProgress, flush, onSync, getScenarios, getProgress, getMisc, sb, SyncState } from "./lib/bytesizedDb";
import { buildRefresher } from "./lib/srs";

function Home() {
  const [sc, setSc] = useState<any[]>([]);
  const [q, setQ] = useState<any[]>([]);
  const [i, setI] = useState(0);
  const [sync, setSync] = useState<SyncState>({ status: "idle", pending: 0 });
  const refresh = async () => {
    setSc(await getScenarios());
  };
  useEffect(() => {
    const off = onSync(setSync);
    return () => {
      off?.();
    };
  }, []);
  useEffect(() => {
    (async () => {
      await syncContent();
      await pullProgress();
      await refresh();
    })();
  }, []);
  const start = (list: any[]) => {
    setQ(list);
    setI(0);
  };
  const refresher = async () => start(buildRefresher(sc, await getMisc(), await getProgress()));
  const cur = q[i];
  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="p-4 flex items-center gap-3 flex-wrap border-b-2 border-ink">
        <h1 className="text-2xl font-black flex-1">ByteSized</h1>
        <span role="status" className="text-sm">
          {sync.status === "error"
            ? `Sync problem: ${sync.error}`
            : sync.status === "offline"
              ? `Offline · ${sync.pending} queued`
              : sync.status === "syncing"
                ? "Syncing…"
                : sync.pending
                  ? `${sync.pending} waiting to sync`
                  : "Up to date"}
        </span>
        {(sync.status === "error" || sync.pending > 0) && (
          <button className="min-h-11 px-3 border-2 border-ink rounded" onClick={flush}>
            Retry sync
          </button>
        )}
        <button
          className="min-h-11 px-3 border-2 border-ink rounded"
          onClick={async () => {
            await syncContent(true);
            refresh();
          }}
        >
          Sync latest pack
        </button>
      </header>
      {cur ? (
        <Player s={cur} onNext={() => (i + 1 < q.length ? setI(i + 1) : setQ([]))} />
      ) : (
        <div className="max-w-xl mx-auto p-4 space-y-3">
          <button className="w-full min-h-14 bg-ink text-white rounded font-bold" onClick={refresher}>
            2-minute refresher
          </button>
          {["CC", "SEC+", "CYSA+", "PT+"].map((c) => (
            <button
              key={c}
              className="w-full min-h-12 border-2 border-ink rounded text-left px-3"
              onClick={() => start(sc.filter((s) => s.cert_code === c))}
            >
              {c} · 3-minute micro-incidents ({sc.filter((s) => s.cert_code === c).length})
            </button>
          ))}
          {!sc.length && <p>No scenarios cached yet. Connect once to download the pack.</p>}
          <p className="text-sm opacity-70">Every scenario is human-reviewed. No exam dumps, no leaderboards.</p>
          <button className="underline" onClick={() => sb.auth.signInWithOAuth({ provider: "github" })}>
            Sign in
          </button>{" "}
          <Link className="underline" to="/admin">
            Admin
          </Link>
        </div>
      )}
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  );
}
