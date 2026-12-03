/* Keeps the Site Updates page working with no signal: the page and its scripts are saved on the phone the first time it is opened.
 * Only the page, its static files and its icons are handled here. Nothing from the API is ever stored by this worker: the
 * updates themselves wait in the phone's own database (see lib/siteQueue.js) until they can be sent. */
const CACHE = "site-v1";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/pm/site", "/site.webmanifest", "/site-icon-192.png"]).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate" && url.pathname === "/pm/site") {         // the page: the newest copy when online, the saved one when not
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("/pm/site", copy)); return res; }).catch(() => caches.match("/pm/site")));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/site.webmanifest" || url.pathname.startsWith("/site-icon-")) {   // files that never change under the same name
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
  }
});
