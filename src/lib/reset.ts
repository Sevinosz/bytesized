export async function resetLocalApp() {
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch {}
  try { for (const k of await caches.keys()) await caches.delete(k); } catch {}
  try { indexedDB.deleteDatabase("bytesized"); } catch {}
  location.reload();
}
