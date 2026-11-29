/* acordes service worker — offline for stage use.
   Static assets: cache-first. Pages (songs, set lists, events, play mode): network-first, fall back to the last copy. */
const VERSION = "v1";
const STATIC = `acordes-static-${VERSION}`;
const PAGES = `acordes-pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";

const PAGE_RE = /^\/(?:$|\?|songs\/|setlists\/|events\/|canciones)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC).then((c) => c.addAll([OFFLINE_URL, "/brand/svg/icon-light.svg", "/brand/svg/icon-dark.svg"])).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("acordes-") && !k.endsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  // Pre-warm a list of URLs (play mode sends every song in the set).
  if (event.data?.type === "warm" && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(PAGES).then((c) =>
        Promise.all(
          event.data.urls.map((u) =>
            fetch(u, { credentials: "same-origin" })
              .then((r) => (r.ok ? c.put(u, r) : null))
              .catch(() => null)
          )
        )
      )
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, APIs, etc. go straight through

  // Hashed build assets and brand files: cache-first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/brand/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      caches.open(STATIC).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Pages: network-first, cache the fresh copy, fall back to cache, then the offline page.
  const isPage = req.mode === "navigate" || req.headers.get("RSC") === "1" || req.destination === "document";
  if (isPage && PAGE_RE.test(url.pathname + (url.search ? "?" : ""))) {
    event.respondWith(
      caches.open(PAGES).then(async (c) => {
        try {
          const res = await fetch(req);
          if (res.ok) c.put(req, res.clone());
          return res;
        } catch {
          const hit = (await c.match(req, { ignoreVary: true })) || (await c.match(url.pathname + url.search, { ignoreVary: true }));
          if (hit) return hit;
          if (req.mode === "navigate") return (await caches.match(OFFLINE_URL)) || Response.error();
          throw new Error("offline");
        }
      })
    );
  }
});
