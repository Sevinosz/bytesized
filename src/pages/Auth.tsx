import { FormEvent, useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { sb } from "../lib/bytesizedDb";
import { useAuth } from "../lib/auth";
import { envOk, envProblem } from "../lib/env";
import { btn } from "../data/tracks";

type Mode = "signin" | "signup" | "link";
type Note = { kind: "ok" | "err"; text: string } | null;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const friendly = (m: string) => /invalid login/i.test(m) ? "Email or password is incorrect." : /not confirmed/i.test(m) ? "Confirm your email first. Check your inbox for the link." : /rate limit|too many/i.test(m) ? "Too many attempts. Wait a minute and try again." : /fetch|network/i.test(m) ? "Could not reach the server. Check your connection." : m;

export default function Auth() {
  const { user, ready } = useAuth(); const loc = useLocation(); const nav = useNavigate();
  const from = (loc.state as any)?.from?.pathname ?? "/";
  const [mode, setMode] = useState<Mode>(loc.pathname === "/signup" ? "signup" : "signin");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [name, setName] = useState(""); const [show, setShow] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [note, setNote] = useState<Note>(null);
  const [sentTo, setSentTo] = useState<"" | "signup" | "link">(""); const [cool, setCool] = useState(0);
  useEffect(() => { if (cool <= 0) return; const t = setTimeout(() => setCool(cool - 1), 1000); return () => clearTimeout(t); }, [cool]);
  const redirectTo = `${location.origin}/`;
  if (ready && user) return <Navigate to={from} replace />; // success path: signed in or confirmed, lands on Home (or the guarded page)

  const switchMode = (m: Mode) => { setMode(m); setErrs({}); setNote(null); setSentTo(""); nav(m === "signup" ? "/signup" : "/login", { replace: true, state: loc.state }); };
  const validate = () => { const e: Record<string, string> = {};
    if (!EMAIL.test(email.trim())) e.email = "Enter a valid email address.";
    if (mode !== "link" && pw.length < 8) e.pw = "Use at least 8 characters.";
    if (mode === "signup" && pw2 !== pw) e.pw2 = "Passwords do not match."; setErrs(e); return !Object.keys(e).length; };
  const guard = () => { if (!envOk) { setNote({ kind: "err", text: `${envProblem} Sign-in is unavailable.` }); return false; } if (!navigator.onLine) { setNote({ kind: "err", text: "You are offline. Sign in when you reconnect. Practice still works." }); return false; } return true; };

  const sendLink = async () => { const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo } }); if (error) throw error; setSentTo("link"); setCool(30); setNote({ kind: "ok", text: `Sign-in link sent to ${email.trim()}.` }); };
  const submit = async (ev: FormEvent) => { ev.preventDefault(); setNote(null); if (!validate() || !guard()) return; setBusy(true);
    try {
      if (mode === "signin") { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pw }); if (error) throw error; }
      else if (mode === "signup") {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: redirectTo, data: { display_name: name.trim() } } }); if (error) throw error;
        if (data.user && data.user.identities?.length === 0) setNote({ kind: "err", text: "An account with this email already exists. Sign in instead." });
        else if (!data.session) { setSentTo("signup"); setCool(30); setNote({ kind: "ok", text: `Confirmation email sent to ${email.trim()}. Open the link to finish and you will land on the home page.` }); }
      } else await sendLink();
    } catch (e: any) { setNote({ kind: "err", text: friendly(e?.message ?? "Something went wrong.") }); } finally { setBusy(false); } };
  const resend = async () => { if (cool > 0 || !guard()) return; setBusy(true); try {
      if (sentTo === "signup") { const { error } = await sb.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: redirectTo } }); if (error) throw error; setCool(30); setNote({ kind: "ok", text: "Email sent again." }); } else await sendLink();
    } catch (e: any) { setNote({ kind: "err", text: friendly(e?.message ?? "Could not resend.") }); } finally { setBusy(false); } };
  const forgot = async () => { setNote(null); if (!EMAIL.test(email.trim())) { setErrs({ email: "Enter your email first." }); return; } if (!guard()) return; setBusy(true);
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/account` }); setBusy(false);
    setNote(error ? { kind: "err", text: friendly(error.message) } : { kind: "ok", text: "Password reset link sent. It opens your account page where you can set a new password." }); };

  const field = (id: string, label: string, el: React.ReactNode) => <div><label htmlFor={id} className="block font-bold text-sm mb-1">{label}</label>{el}{errs[id] && <p id={`${id}-e`} className="text-sm text-red-800 mt-1">{errs[id]}</p>}</div>;
  const inp = "w-full min-h-11 px-3 border-2 border-ink bg-white";
  const tab = (m: Mode, l: string) => <button role="tab" type="button" aria-selected={mode === m} onClick={() => switchMode(m)} className={`flex-1 min-h-11 font-bold border-2 border-ink transition-colors ${mode === m ? "bg-yellow-300" : "bg-white"}`}>{l}</button>;
  return <main className="max-w-4xl mx-auto p-4 grid md:grid-cols-2 gap-8 items-start">
    <section className="rise"><h1 className="font-display font-extrabold text-4xl leading-tight">Keep your progress with you.</h1>
      <p className="mt-3 max-w-prose">An account syncs your review schedule and weak spots across devices. Practice works without one, and anything you do offline syncs when you sign in.</p></section>
    <section className="bg-white border-2 border-ink p-4 space-y-4 rise" style={{ animationDelay: "60ms" }}>
      <div role="tablist" aria-label="Account" className="flex gap-1">{tab("signin", "Sign in")}{tab("signup", "Create account")}{tab("link", "Email link")}</div>
      <form onSubmit={submit} noValidate className="space-y-3">
        {mode === "signup" && field("name", "Display name (optional)", <input id="name" className={inp} value={name} maxLength={60} autoComplete="nickname" onChange={e => setName(e.target.value)} />)}
        {field("email", "Email", <input id="email" type="email" className={inp} value={email} autoComplete="email" aria-invalid={!!errs.email} aria-describedby={errs.email ? "email-e" : undefined} onChange={e => setEmail(e.target.value)} />)}
        {mode !== "link" && field("pw", "Password", <div className="flex gap-1"><input id="pw" type={show ? "text" : "password"} className={inp} value={pw} autoComplete={mode === "signup" ? "new-password" : "current-password"} aria-invalid={!!errs.pw} aria-describedby={errs.pw ? "pw-e" : undefined} onChange={e => setPw(e.target.value)} />
          <button type="button" className={`${btn} bg-white text-sm`} aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></div>)}
        {mode === "signup" && field("pw2", "Confirm password", <input id="pw2" type={show ? "text" : "password"} className={inp} value={pw2} autoComplete="new-password" aria-invalid={!!errs.pw2} aria-describedby={errs.pw2 ? "pw2-e" : undefined} onChange={e => setPw2(e.target.value)} />)}
        <button disabled={busy} className={`${btn} w-full bg-ink text-white disabled:opacity-60`}>{busy ? "Working" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Email me a link"}</button>
      </form>
      {mode === "signin" && <button type="button" disabled={busy} className="underline min-h-11" onClick={forgot}>Forgot password?</button>}
      {note && <p role={note.kind === "err" ? "alert" : "status"} className={`border-2 p-3 ${note.kind === "err" ? "border-red-800 bg-red-100 text-red-900" : "border-emerald-800 bg-emerald-100 text-emerald-900"}`}>{note.text}</p>}
      {sentTo && <button type="button" disabled={cool > 0 || busy} className={`${btn} bg-white disabled:opacity-60`} onClick={resend}>{cool > 0 ? `Resend in ${cool}s` : "Resend email"}</button>}
    </section></main>;
}
