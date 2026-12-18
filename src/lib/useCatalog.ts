import { useCallback, useEffect, useMemo, useState } from "react";
import { syncContent, pullProgress, flush, getScenarios, getProgress, getMisc } from "./bytesizedDb";
import { buildRefresher, isDue, weight, type Progress, type Miscon } from "./srs";
import { SEED_SCENARIOS } from "../data/seedScenarios";
import { TRACKS } from "../data/tracks";

/** Local-first catalog: IndexedDB + built-in seeds, refreshed from Supabase in the background. */
export function useCatalog() {
  const [sc, setSc] = useState<any[]>([]); const [prog, setProg] = useState<Progress[]>([]); const [mis, setMis] = useState<Miscon[]>([]); const [ready, setReady] = useState(false);
  const reload = useCallback(async () => {
    const [s, p, m] = await Promise.all([getScenarios().catch(() => []), getProgress().catch(() => []), getMisc().catch(() => [])]);
    setSc(s); setProg(p); setMis(m); setReady(true);
  }, []);
  useEffect(() => { let on = true; (async () => { await reload(); try { await syncContent(); await pullProgress(); await flush(); } catch {} if (on) await reload(); })(); return () => { on = false; }; }, [reload]);

  const scenarios = useMemo(() => { const have = new Set(sc.map(s => `${s.cert_code}:${s.slug}`)); return [...sc, ...SEED_SCENARIOS.filter(s => !have.has(`${s.cert_code}:${s.slug}`))] as any[]; }, [sc]);
  const stats = useMemo(() => Object.fromEntries(TRACKS.map(t => {
    const list = scenarios.filter(s => s.cert_code === t.code); const ids = new Set(list.map(s => s.id)); const mine = prog.filter(p => ids.has(p.scenario_id));
    return [t.code, { total: list.length, done: mine.filter(p => p.correct > 0).length, due: mine.filter(p => isDue(p)).length }];
  })) as Record<string, { total: number; done: number; due: number }>, [scenarios, prog]);
  const weak = useMemo(() => mis.filter(m => weight(m) >= 0.5).length, [mis]);
  const refresher = useMemo(() => buildRefresher(scenarios, mis, prog), [scenarios, mis, prog]);
  const queueFor = useCallback((code: string) => {
    const rank = (s: any) => { const p = prog.find(x => x.scenario_id === s.id); return !p ? 1 : isDue(p) ? 0 : 2; };
    return scenarios.filter(s => s.cert_code === code).sort((a, b) => rank(a) - rank(b));
  }, [scenarios, prog]);
  const daily = useCallback((code: string) => {
    const list = scenarios.filter(s => s.cert_code === code).sort((a, b) => String(a.id).localeCompare(String(b.id)));
    return list.length ? list[Math.floor(Date.now() / 864e5) % list.length] : null;
  }, [scenarios]);
  return { ready, scenarios, stats, weak, refresher, queueFor, daily, reload };
}
