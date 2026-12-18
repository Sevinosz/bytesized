import { Component, ReactNode } from "react";
import { resetLocalApp } from "../lib/reset";
export default class ErrorBoundary extends Component<{ children: ReactNode }, { err?: Error }> {
  state: { err?: Error } = {};
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) { console.error("ByteSized crashed:", err); }
  render() {
    if (!this.state.err) return this.props.children;
    return <main className="min-h-screen bg-paper text-ink p-6 flex items-center"><div className="max-w-lg border-2 border-ink bg-white p-5">
      <h1 className="font-display text-2xl font-extrabold">Something broke on this screen.</h1>
      <p className="mt-2">Your saved progress is safe on this device. Reload, or clear the cached app if the problem repeats.</p>
      <pre className="mt-3 text-sm bg-paper p-2 overflow-x-auto">{this.state.err.message}</pre>
      <div className="mt-4 flex gap-2 flex-wrap">
        <button className="min-h-11 px-4 bg-ink text-white" onClick={() => location.reload()}>Reload</button>
        <button className="min-h-11 px-4 border-2 border-ink" onClick={resetLocalApp}>Clear cached app and reload</button></div></div></main>;
  }
}
