import { useEffect, useState } from "react";
import { LogDrill, CommandDrill, PolicyDrill } from "./Drills";
import { review, bumpMisconception, Progress } from "../lib/srs";
import { saveProgress, saveMisc, saveCheckpoint, clearCheckpoint, getCheckpoint, getProgress, getMisc } from "../lib/bytesizedDb";

/** Plays one scenario; resumes from checkpoint; records SRS + misconception results. */
export default function Player({ s, onNext }: { s: any; onNext: () => void }) {
  const [res, setRes] = useState<null | boolean>(null); const [conf, setConf] = useState(3); const [init, setInit] = useState<any>(undefined);
  useEffect(() => { setRes(null); setInit(undefined); getCheckpoint(s.id).then(c => setInit(c?.state ?? [])); }, [s.id]);
  const done = async (ok: boolean) => {
    setRes(ok); await clearCheckpoint(s.id);
    const prev = (await getProgress()).find(p => p.scenario_id === s.id) ?? { scenario_id: s.id, attempts: 0, correct: 0, ease: 2.3, interval_days: 0, due_at: new Date().toISOString() } as Progress;
    await saveProgress(review(prev, ok, conf));
    if (!ok) { const m = bumpMisconception(await getMisc(), s.cert_code, s.payload.misconception_tag); await saveMisc(m.find(x => x.misconception_tag === s.payload.misconception_tag)!); }
  };
  const ck = (state: any) => saveCheckpoint(s.id, state);
  if (init === undefined) return null;
  return <section className="max-w-xl mx-auto p-4"><h2 className="text-xl font-bold mb-2">{s.title}</h2>
    {res === null ? <>
      {s.kind === "log" && <LogDrill p={s.payload} onDone={done} initial={init} onChange={ck} />}
      {s.kind === "command" && <CommandDrill p={s.payload} onDone={done} initial={init} onChange={ck} />}
      {s.kind === "policy" && <PolicyDrill p={s.payload} onDone={done} />}
      <label className="block mt-4">How sure were you? <input type="range" min={1} max={5} value={conf} onChange={e => setConf(+e.target.value)} /></label></>
    : <div role="status"><p className="font-bold">{res ? "Correct." : "Not quite."}</p><p className="my-2">{s.payload.explanation}</p>
        <button className="min-h-11 px-4 bg-ink text-white rounded" onClick={onNext}>Next</button></div>}
  </section>;
}
