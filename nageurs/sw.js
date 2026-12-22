// Le Grimoire des Nageurs : garde l'appli en cache pour qu'elle s'ouvre sans réseau au bord du bassin.
// À chaque nouvelle version : changer le numéro de CACHE (nageurs-v1 → nageurs-v2…).
const CACHE = 'nageurs-v5';
const FICHIERS = ['./', 'index.html', 'donnees.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-180.png', 'animaux/grenouille.webp', 'animaux/loutre.webp', 'animaux/manchot.webp', 'animaux/dauphin.webp', 'animaux/orque.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nageurs-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
