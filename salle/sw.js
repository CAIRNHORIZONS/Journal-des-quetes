// Salle d'arme : page gardée en cache pour s'ouvrir tout de suite, même sans réseau au fond de la salle (les combats attendent sur le téléphone)
const CACHE = 'salle-v13';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-180.png', 'img/decor.jpg', 'img/curl-1.webp', 'img/curl-2.webp', 'img/boeuf-1.webp', 'img/boeuf-2.webp', 'img/battant-g.webp', 'img/battant-d.webp', 'img/cadre.webp', 'img/seance-cavalier.webp', 'img/seance-belier.webp', 'img/seance-archere.webp', 'img/seance-adoubement.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('salle-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.includes('/salle/')) return; // seulement nos fichiers
  e.respondWith(fetch(e.request).then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
