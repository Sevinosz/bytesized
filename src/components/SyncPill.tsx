import { useEffect, useState } from "react";
import { flush, onSync, type SyncState } from "../lib/bytesizedDb";
import { btn } from "../data/tracks";

export function useSync() {
  const [s, set] = useState<SyncState>({ status: "idle", pending: 0 });
  useEffect(() => { const off = onSync(set); return () => { off(); }; }, []);
  return s;
}
export function syncLabel(s: SyncState) {
  return s.status === "error" ? "Sync issue. Using saved content" : s.status === "offline" ? `Offline${s.pending ? `, ${s.pending} saved` : ""}` : s.status === "syncing" ? "Syncing"
    : s.signedOut && s.pending ? `${s.pending} saved here. Sign in to sync` : s.pending ? `${s.pending} waiting to sync` : "Up to date";
}
export default function SyncPill({ s }: { s: SyncState }) {
  const syncing = s.status === "syncing", bad = s.status === "error", off = s.status === "offline";
  const tone = bad ? "bg-red-100 text-red-900 border-red-800" : off ? "bg-amber-100 text-amber-900 border-amber-800" : syncing ? "bg-sky-100 text-sky-900 border-sky-800" : "bg-emerald-100 text-emerald-900 border-emerald-800";
  return <div className="flex items-center gap-2 flex-wrap">
    <span role="status" title={s.error} className={`inline-flex items-center gap-2 border-2 px-3 py-1 text-sm font-bold ${tone}`}>
      <span aria-hidden className={`size-2.5 rounded-full bg-current ${syncing ? "animate-pulse" : ""}`} />{syncLabel(s)}</span>
    {(bad || (s.pending > 0 && !s.signedOut && !syncing)) && <button className={`${btn} text-sm bg-white`} onClick={flush}>Retry sync</button>}
  </div>;
}
