// Cours particuliers : l'appli s'ouvre même sans réseau. Changer CACHE à chaque version.
const CACHE = 'cours-v1';
const FICHIERS = ['./', 'index.html', 'cours.js', '../nageurs/donnees.js', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'].concat(['grenouille', 'loutre', 'manchot', 'dauphin', 'orque'].map(a => 'animaux/' + a + '.webp'));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cours-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // appels au script Google : jamais en cache
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
