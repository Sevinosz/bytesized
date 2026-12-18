import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { envOk, envProblem } from "../lib/env";
import SyncPill, { useSync } from "./SyncPill";

export default function Shell() {
  const { user, profile } = useAuth(); const sync = useSync();
  const items: [string, string][] = [["/menu", "Menu"], ["/", "Practice"], ["/discuss", "Discuss"], user ? ["/account", "Account"] : ["/auth", "Sign in"]];
  if (profile?.role === "admin" || profile?.role === "reviewer") items.push(["/admin", "Studio"]);
  return <div className="min-h-screen">
    <header className="border-b-2 border-ink bg-white"><div className="max-w-4xl mx-auto p-3 flex items-center gap-3 flex-wrap">
      <Link to="/menu" className="font-display font-extrabold text-2xl min-h-11 inline-flex items-center">ByteSized</Link>
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto flex-1">{items.map(([to, label]) =>
        <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `min-h-11 px-3 inline-flex items-center font-bold border-2 whitespace-nowrap transition-colors ${isActive ? "border-ink bg-yellow-300" : "border-transparent hover:border-ink"}`}>{label}</NavLink>)}</nav>
      <SyncPill s={sync} /></div></header>
    {!envOk && <p role="alert" className="max-w-4xl mx-auto m-4 border-2 border-amber-800 bg-amber-100 text-amber-950 p-3">{envProblem} Showing built-in sample incidents. Add the Supabase variables in Vercel and redeploy.</p>}
    <Outlet /></div>;
}
