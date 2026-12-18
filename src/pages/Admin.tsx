import { useEffect, useState } from "react";
import { sb } from "../lib/bytesizedDb";
import { Scenario } from "../lib/schema";

export default function Admin() {
  const [role, setRole] = useState<string>(); const [rows, setRows] = useState<any[]>([]); const [text, setText] = useState(""); const [msg, setMsg] = useState("");
  const load = async () => { const { data } = await sb.from("scenarios").select("*").order("updated_at", { ascending: false }); setRows(data ?? []); };
  useEffect(() => { sb.auth.getUser().then(async ({ data }) => { if (!data.user) return setRole("none");
    const { data: p } = await sb.from("profiles").select("role").eq("id", data.user.id).single(); setRole(p?.role); load(); }); }, []);
  if (role !== "admin" && role !== "reviewer") return <p className="p-6">{role ? "Sign in with an admin or reviewer account to open the Content Studio." : "Checking access…"}</p>;
  const save = async (raw: any[]) => {
    const { data: u } = await sb.auth.getUser(); const out: any[] = [];
    for (const [i, r] of raw.entries()) { const v = Scenario.safeParse(r); if (!v.success) return setMsg(`Item ${i + 1}: ${v.error.issues.map(x => x.path.join(".") + " " + x.message).join("; ")}`);
      out.push({ ...v.data, reviewed_by: v.data.status === "published" ? u.user!.id : v.data.reviewed_by }); }
    const { error } = await sb.from("scenarios").upsert(out, { onConflict: "cert_code,slug" });
    setMsg(error ? error.message : `Saved ${out.length}.`); load();
  };
  const setStatus = async (id: string, status: string) => { await sb.from("scenarios").update({ status, ...(status === "published" ? { reviewed_at: new Date().toISOString() } : {}) }).eq("id", id); load(); };
  const clone = (r: any) => setText(JSON.stringify({ ...r, id: undefined, slug: r.slug + "-copy", status: "draft", reviewed_at: null }, null, 2));
  const exp = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })); a.download = "scenarios.json"; a.click(); };
  return <div className="max-w-3xl mx-auto p-4 space-y-4"><h1 className="text-2xl font-bold">Content Studio</h1>
    <textarea className="w-full h-56 font-mono text-sm border-2 border-ink p-2" value={text} onChange={e => setText(e.target.value)} placeholder="Paste one scenario or an array of scenarios as JSON" aria-label="Scenario JSON" />
    <div className="flex gap-2 flex-wrap">
      <button className="min-h-11 px-4 bg-ink text-white rounded" onClick={() => { try { const j = JSON.parse(text); save(Array.isArray(j) ? j : [j]); } catch (e: any) { setMsg("Invalid JSON: " + e.message); } }}>Validate and save</button>
      <button className="min-h-11 px-4 border-2 border-ink rounded" onClick={exp}>Export all</button></div>
    {msg && <p role="status">{msg}</p>}
    <ul className="divide-y">{rows.map(r => <li key={r.id} className="py-2 flex items-center gap-2 flex-wrap"><span className="flex-1">{r.cert_code} · {r.title} <em>({r.status} v{r.version})</em></span>
      <button onClick={() => setText(JSON.stringify(r, null, 2))}>Edit</button><button onClick={() => clone(r)}>Clone</button>
      {r.status !== "published" ? <button onClick={() => setStatus(r.id, "published")}>Publish</button> : <button onClick={() => setStatus(r.id, "draft")}>Unpublish</button>}
      <button onClick={() => setStatus(r.id, "archived")}>Archive</button></li>)}</ul></div>;
}
