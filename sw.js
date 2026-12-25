// Keeps a copy of the game on the phone so that it works offline.
// When online, the newest version is always fetched.
const CACHE = "schluckspiel";
const FILES = ["./", "index.html", "style.css", "cards.js", "game.js",
  "fonts/abril-fatface.woff2", "fonts/figtree-500.woff2", "fonts/figtree-700.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) await cache.put(e.request, fresh.clone());
      return fresh;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
