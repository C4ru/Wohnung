/* Service Worker für die Küchen-Planung.
 *
 * Zweck: macht die Seite installierbar (Vollbild-Start vom Home-Bildschirm) und
 * offline verfügbar. Die HTML-Datei ist bereits vollständig eigenständig – alle
 * Bibliotheken, Modelle und Icons stecken in ihr. Der Worker muss daher nur die
 * Seite selbst aus dem Cache liefern.
 *
 * Wichtig: Die Seite wird über ihren EIGENEN Pfad gecacht (self.registration.scope),
 * nicht über einen fest verdrahteten Dateinamen. So funktioniert derselbe Worker,
 * egal ob die Datei index.html, kueche-3d.html oder sonst wie heißt – und ob sie
 * in der Wurzel oder in einem Unterordner liegt.
 *
 * Wird nur gebraucht, wenn die Datei über http(s) ausgeliefert wird. Beim Öffnen
 * per Doppelklick (file://) registriert der Browser keinen Service Worker – dort
 * funktioniert die Seite trotzdem, nur ohne Installation.
 */
const CACHE = 'kueche-planung-v2';

// Startseite dieses Scopes ermitteln (ohne Dateiname zu kennen)
const SCOPE = self.registration.scope;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.add(new Request(SCOPE, { cache: 'reload' })))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // Seite selbst: erst Cache, dann Netz (und dabei nachlegen)
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match(SCOPE).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(SCOPE, copy));
          return res;
        }).catch(() => caches.match(SCOPE));
      })
    );
    return;
  }

  // Alles andere: Cache zuerst, sonst Netz
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).catch(() => hit))
  );
});
