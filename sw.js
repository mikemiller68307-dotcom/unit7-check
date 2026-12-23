const CACHE_NAME = "unit7-check-v7";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css?v=7",
  "./engine.js?v=7",
  "./factcheck.js?v=7",
  "./app.js?v=7",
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

  const isCore = event.request.mode === "navigate" || /\.(?:html|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/");

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request, isCore ? { cache: "no-cache" } : undefined)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      if (isCore) return fetchPromise.then((r) => r || cached);
      return cached || fetchPromise;
    })
  );
});
