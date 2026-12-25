// Le Coffre : réseau d'abord (contenu frais), copie locale si hors ligne.
const CACHE = "coffre-v8";
const FICHIERS = ["./", "index.html", "styles.css", "app.js", "entree.js", "revision.js", "cours.js", "modele.js", "valeurs.js", "logo.svg", "polices/geist.woff2", "polices/geist-mono.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).pathname.startsWith("/api/")) return; // un cours ancien ne doit pas passer pour actuel
  e.respondWith(fetch(e.request).then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); return r; })
    .catch(() => caches.match(e.request)));
});
