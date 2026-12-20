// Journal V2 : garde les fichiers de l'appli pour un démarrage instantané (les données viennent toujours du script Google).
const CACHE = 'v2-10';
const FICHIERS = ['./', 'index.html', 'v2.css', 'manifest.webmanifest', 'js/commun.js', 'js/pont.js', 'js/demo.js', 'js/aujourdhui.js',
  'js/plan.js', 'js/voliere.js', 'js/tresor.js', 'js/app.js', 'fresques/jour.jpg', 'fresques/plan.jpg', 'fresques/voliere.jpg', 'fresques/tresor.jpg', '../icone-180.png', '../icone-flamme-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
// ne vide que ses propres caches (v2-…), jamais ceux du Journal actuel ni des autres applis
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('v2-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
// 16/12 : l'appli démarre sur sa copie (instantané, même avec le réseau faible de la piscine) et se met à jour en fond ;
// la nouvelle version des fichiers sert à l'ouverture suivante. Les données, elles, viennent toujours du script.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const reseau = fetch(e.request).then(r => { if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); } return r; });
  e.respondWith(caches.match(e.request).then(m => { if (m) { e.waitUntil(reseau.catch(() => null)); return m; } return reseau; }));
});
