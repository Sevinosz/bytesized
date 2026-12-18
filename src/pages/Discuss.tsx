import { Link } from "react-router-dom";

export default function Discuss() {
  return (
    <main className="min-h-screen p-6 max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Discussion</h1>
      <p className="text-sm opacity-80">
        Community incident discussions are coming soon.
      </p>
      <Link className="underline" to="/">Back to tracks</Link>
    </main>
  );
}
