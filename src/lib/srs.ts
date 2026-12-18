// SM-2-style scheduler + misconception weighting. Pure functions, easy to test.
export type Progress = { scenario_id: string; attempts: number; correct: number; ease: number; interval_days: number; due_at: string; confidence?: number | null };
const DAY = 864e5;
export function review(p: Progress, correct: boolean, confidence = 3, now = Date.now()): Progress {
  let { ease, interval_days: i } = p;
  if (correct) { i = i === 0 ? 1 : i < 2 ? 3 : i * ease; ease = Math.max(1.3, ease + (confidence >= 4 ? 0.1 : confidence <= 2 ? -0.05 : 0)); }
  else { i = 0.25; ease = Math.max(1.3, ease - 0.2); } // retry in ~6h
  return { ...p, attempts: p.attempts + 1, correct: p.correct + +correct, ease, interval_days: i, confidence, due_at: new Date(now + i * DAY).toISOString() };
}
export const isDue = (p: Progress, now = Date.now()) => new Date(p.due_at).getTime() <= now;
export type Miscon = { cert_code: string; misconception_tag: string; miss_count: number; strength: number; last_miss: string };
// strength decays with a 14-day half-life so old mistakes fade unless repeated
export const weight = (m: Miscon, now = Date.now()) => m.strength * Math.pow(0.5, (now - new Date(m.last_miss).getTime()) / (14 * DAY));
export function bumpMisconception(list: Miscon[], cert: string, tag: string, now = Date.now()): Miscon[] {
  const k = list.find(m => m.cert_code === cert && m.misconception_tag === tag);
  const iso = new Date(now).toISOString();
  return k ? list.map(m => m === k ? { ...m, miss_count: m.miss_count + 1, strength: weight(m, now) + 1, last_miss: iso } : m)
           : [...list, { cert_code: cert, misconception_tag: tag, miss_count: 1, strength: 1, last_miss: iso }];
}
// 2-minute refresher: ~4 scenarios, top weak tags first, due items break ties
export function buildRefresher<T extends { id: string; cert_code: string; payload: any }>(scn: T[], mis: Miscon[], prog: Progress[], cert?: string, n = 4): T[] {
  const w = new Map(mis.map(m => [`${m.cert_code}:${m.misconception_tag}`, weight(m)]));
  const due = new Set(prog.filter(p => isDue(p)).map(p => p.scenario_id));
  return scn.filter(s => !cert || s.cert_code === cert)
    .map(s => ({ s, score: (w.get(`${s.cert_code}:${s.payload.misconception_tag}`) ?? 0) * 2 + (due.has(s.id) ? 1 : 0) }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, n).map(x => x.s);
}
