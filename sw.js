const CACHE_NAME = "unit7-check-v4b";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./engine.js",
  "./factcheck.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      // Network-first for HTML/JS/CSS so updates (e.g. on iPhone) show up right after reload;
      // fall back to cache when offline.
      const isCore = event.request.mode === "navigate" || /\.(?:html|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/");
      if (isCore) return fetchPromise.then((r) => r || cached);
      return cached || fetchPromise;
    })
  );
});
