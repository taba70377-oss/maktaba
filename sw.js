/* عامل خدمة خزانة الكتب: يحفظ هيكل التطبيق ليعمل بلا إنترنت. */
const CACHE_NAME = "khizanat-cache-v1";

const PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/maskable-512.png",
  "./assets/fonts/cairo-400-normal-arabic.woff2",
  "./assets/fonts/cairo-400-normal-latin.woff2",
  "./assets/fonts/cairo-500-normal-arabic.woff2",
  "./assets/fonts/cairo-500-normal-latin.woff2",
  "./assets/fonts/cairo-600-normal-arabic.woff2",
  "./assets/fonts/cairo-600-normal-latin.woff2",
  "./assets/fonts/cairo-700-normal-arabic.woff2",
  "./assets/fonts/cairo-700-normal-latin.woff2",
  "./assets/fonts/cairo-800-normal-arabic.woff2",
  "./assets/fonts/cairo-800-normal-latin.woff2",
  "./assets/fonts/amiri-400-normal-arabic.woff2",
  "./assets/fonts/amiri-400-normal-latin.woff2",
  "./assets/fonts/amiri-700-normal-arabic.woff2",
  "./assets/fonts/amiri-700-normal-latin.woff2"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
