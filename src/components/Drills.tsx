import { useState, type DragEvent } from "react";
const btn = "min-h-11 px-3 rounded border-2 border-ink text-left focus-visible:outline focus-visible:outline-4 focus-visible:outline-amber-500";
type Done = (ok: boolean) => void;

export function LogDrill({ p, onDone, initial = [] as number[], onChange }: { p: any; onDone: Done; initial?: number[]; onChange?: (s: number[]) => void }) {
  const [sel, setSel] = useState<number[]>(initial);
  const toggle = (i: number) => { const n = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]; setSel(n); onChange?.(n); };
  return <div><p className="mb-3">{p.prompt}</p>
    <ul className="font-mono text-sm space-y-1 overflow-x-auto">{p.lines.map((l: string, i: number) =>
      <li key={i}><button aria-pressed={sel.includes(i)} onClick={() => toggle(i)} className={`${btn} w-full whitespace-nowrap ${sel.includes(i) ? "bg-amber-300" : "bg-white"}`}>{l}</button></li>)}</ul>
    <button className={`${btn} mt-4 bg-ink text-white`} onClick={() => onDone([...sel].sort().join() === [...p.answers].sort().join())}>Check highlights</button></div>;
}

export function CommandDrill({ p, onDone, initial = [] as string[], onChange }: { p: any; onDone: Done; initial?: string[]; onChange?: (s: string[]) => void }) {
  const [built, setBuilt] = useState<string[]>(initial);
  const upd = (n: string[]) => { setBuilt(n); onChange?.(n); };
  const free = p.tokens.filter((t: string) => !built.includes(t));
  const drop = (e: DragEvent) => { const t = e.dataTransfer.getData("t"); if (t) upd([...built, t]); };
  return <div><p className="mb-3">{p.prompt}</p>
    <div onDragOver={e => e.preventDefault()} onDrop={drop} aria-label="Command line" className="min-h-14 p-2 border-2 border-dashed border-ink font-mono flex flex-wrap gap-2">
      {built.map((t, i) => <button key={i} className={btn} onClick={() => upd(built.filter((_, j) => j !== i))} aria-label={`Remove ${t}`}>{t}</button>)}
      {!built.length && <span className="opacity-60">Drag or tap tokens</span>}</div>
    <div className="flex flex-wrap gap-2 mt-3 font-mono">{free.map((t: string) =>
      <button key={t} draggable onDragStart={e => e.dataTransfer.setData("t", t)} onClick={() => upd([...built, t])} className={`${btn} bg-white`}>{t}</button>)}</div>
    <button className={`${btn} mt-4 bg-ink text-white`} onClick={() => onDone(built.join(" ") === p.answer.join(" "))}>Run command</button></div>;
}

export function PolicyDrill({ p, onDone }: { p: any; onDone: Done }) {
  const [c, setC] = useState<number | null>(null);
  return <div><p className="mb-3">{p.prompt}</p>
    <div role="radiogroup" className="space-y-2">{p.options.map((o: string, i: number) =>
      <button key={i} role="radio" aria-checked={c === i} onClick={() => setC(i)} className={`${btn} w-full ${c === i ? "bg-amber-300" : "bg-white"}`}>{o}</button>)}</div>
    <button disabled={c === null} className={`${btn} mt-4 bg-ink text-white disabled:opacity-40`} onClick={() => onDone(c === p.answer)}>Apply policy</button></div>;
}
