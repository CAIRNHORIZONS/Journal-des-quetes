// Journal V2 : garde les fichiers de l'appli pour un démarrage instantané (les données viennent toujours du script Google).
const CACHE = 'v2-6';
const FICHIERS = ['./', 'index.html', 'v2.css', 'manifest.webmanifest', 'js/commun.js', 'js/pont.js', 'js/demo.js', 'js/aujourdhui.js',
  'js/plan.js', 'js/voliere.js', 'js/tresor.js', 'js/app.js', 'fresques/jour.jpg', 'fresques/plan.jpg', 'fresques/voliere.jpg', 'fresques/tresor.jpg', '../icone-180.png', '../icone-flamme-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
// ne vide que ses propres caches (v2-…), jamais ceux du Journal actuel ni des autres applis
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('v2-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); return r; })
    .catch(() => caches.match(e.request)));
});
