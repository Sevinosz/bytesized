import { openDB, DBSchema } from "idb";
import type { Progress, Miscon } from "./srs";
import { sb } from "./supabase";
import { envOk } from "./env";
export { sb };
export type SyncState = { status: "idle" | "syncing" | "offline" | "error"; error?: string; pending: number; lastSync?: string; signedOut?: boolean };
interface DB extends DBSchema {
  scenarios: { key: string; value: any }; progress: { key: string; value: Progress };
  misc: { key: string; value: Miscon & { k: string } }; checkpoints: { key: string; value: { scenario_id: string; state: any; updated_at: string } };
  outbox: { key: number; value: { table: string; row: any; onConflict: string } };
  meta: { key: string; value: any };
}
const db = openDB<DB>("bytesized", 1, { upgrade(d) {
  d.createObjectStore("scenarios", { keyPath: "id" }); d.createObjectStore("progress", { keyPath: "scenario_id" });
  d.createObjectStore("misc", { keyPath: "k" }); d.createObjectStore("checkpoints", { keyPath: "scenario_id" });
  d.createObjectStore("outbox", { autoIncrement: true }); d.createObjectStore("meta");
}});
db.catch(() => {}); // storage can be blocked (private mode); callers handle their own rejections
let state: SyncState = { status: "idle", pending: 0 }; const subs = new Set<(s: SyncState) => void>();
const set = (p: Partial<SyncState>) => { state = { ...state, ...p }; subs.forEach(f => f(state)); };
export const onSync = (f: (s: SyncState) => void) => { subs.add(f); f(state); return () => { subs.delete(f); }; };
const fail = (e: any) => set({ status: navigator.onLine ? "error" : "offline", error: e?.message ?? String(e) });
const hasSession = async () => { try { return !!(await sb.auth.getSession()).data.session; } catch { return false; } };

export async function syncContent(force = false) {
  if (!envOk) return;
  set({ status: "syncing", error: undefined });
  try {
    const d = await db;
    const { data: m, error: e1 } = await sb.from("content_meta").select("content_version").single(); if (e1) throw e1;
    if (!force && (await d.get("meta", "cv")) === m.content_version) return set({ status: "idle" });
    const { data, error } = await sb.from("scenarios").select("*").eq("status", "published"); if (error) throw error;
    const tx = d.transaction("scenarios", "readwrite"); await tx.store.clear(); await Promise.all(data!.map(r => tx.store.put(r))); await tx.done;
    await d.put("meta", m.content_version, "cv"); set({ status: "idle", lastSync: new Date().toISOString() });
  } catch (e) { fail(e); }
}
export const getScenarios = async () => (await db).getAll("scenarios");

export async function pullProgress() {
  if (!envOk || !(await hasSession())) return;
  set({ status: "syncing" });
  try {
    const d = await db;
    const [p, m, c] = await Promise.all([sb.from("user_progress").select("*"), sb.from("user_misconceptions").select("*"), sb.from("user_checkpoints").select("*")]);
    for (const r of [p, m, c]) if (r.error) throw r.error;
    for (const r of p.data!) { const l = await d.get("progress", r.scenario_id); if (!l || new Date(r.updated_at) >= new Date((l as any).updated_at ?? 0)) await d.put("progress", r); }
    for (const r of m.data!) await d.put("misc", { ...r, k: `${r.cert_code}:${r.misconception_tag}` });
    for (const r of c.data!) { const l = await d.get("checkpoints", r.scenario_id); if (!l || r.updated_at > l.updated_at) await d.put("checkpoints", r); }
    set({ status: "idle", lastSync: new Date().toISOString() });
  } catch (e) { fail(e); }
}
async function queue(table: string, row: any, onConflict: string) {
  if (String(row.scenario_id ?? "").startsWith("seed-")) return; // built-in sample incidents stay on this device
  const d = await db; await d.add("outbox", { table, row, onConflict }); set({ pending: await d.count("outbox") }); flush();
}
/** Failed items stay queued. Signed-out learners keep everything on-device and sync after sign-in. */
export async function flush() {
  try {
    const d = await db; const keys = await d.getAllKeys("outbox");
    if (!keys.length) return set({ status: "idle", pending: 0, signedOut: false });
    if (!envOk) return set({ pending: keys.length });
    if (!navigator.onLine) return set({ status: "offline", pending: keys.length });
    if (!(await hasSession())) return set({ status: "idle", pending: keys.length, signedOut: true });
    set({ status: "syncing", signedOut: false });
    for (const k of keys) {
      const it = (await d.get("outbox", k))!;
      const { error } = await sb.from(it.table).upsert(it.row, { onConflict: it.onConflict });
      if (error) return set({ status: "error", error: `${it.table}: ${error.message}`, pending: await d.count("outbox") });
      await d.delete("outbox", k);
    }
    set({ status: "idle", pending: 0, lastSync: new Date().toISOString(), error: undefined });
  } catch (e) { fail(e); }
}
addEventListener("online", flush);
const strip = (r: any) => { const { id: _i, user_id: _u, ...x } = r; return x; };
export async function saveProgress(p: Progress) { const d = await db; const row = { ...p, updated_at: new Date().toISOString() }; await d.put("progress", row as any); await queue("user_progress", strip(row), "user_id,scenario_id"); }
export async function saveMisc(m: Miscon) { const d = await db; await d.put("misc", { ...m, k: `${m.cert_code}:${m.misconception_tag}` }); const { k: _k, id: _i, user_id: _u, ...clean } = m as any; await queue("user_misconceptions", clean, "user_id,cert_code,misconception_tag"); }
export async function saveCheckpoint(scenario_id: string, st: any) { const d = await db; const row = { scenario_id, state: st, updated_at: new Date().toISOString() }; await d.put("checkpoints", row); await queue("user_checkpoints", row, "user_id,scenario_id"); }
export const clearCheckpoint = async (id: string) => (await db).delete("checkpoints", id);
export const getCheckpoint = async (id: string) => (await db).get("checkpoints", id);
export const getProgress = async () => (await db).getAll("progress");
export const getMisc = async () => (await db).getAll("misc") as Promise<Miscon[]>;
/** Wipes per-user local data (progress, misconceptions, checkpoints, unsynced outbox). Content cache is kept. */
export async function clearUserData() {
  const d = await db;
  for (const s of ["progress", "misc", "checkpoints", "outbox"] as const) await d.clear(s);
  set({ pending: 0, signedOut: false, error: undefined, status: "idle" });
}
