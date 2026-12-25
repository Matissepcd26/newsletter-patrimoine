// Le Coffre : réseau d'abord (contenu frais), copie locale si hors ligne.
const CACHE = "coffre-v5";
const FICHIERS = ["./", "index.html", "styles.css", "app.js", "revision.js", "modele.js", "logo.svg", "polices/geist.woff2", "polices/geist-mono.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); return r; })
    .catch(() => caches.match(e.request)));
});
