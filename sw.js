/* Service worker : garde l'app en mémoire pour qu'elle démarre vite,
   même avec un mauvais réseau. Change VERSION à chaque mise en ligne
   d'une nouvelle version, pour que les téléphones la récupèrent. */
const VERSION='v11';
const SHELL = 'shell-' + VERSION;
const LIBS = 'libs-' + VERSION;
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/config.js', 'js/partenaires.js','js/lieux.js','js/evenements.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const LIB_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fichiers de l'app : réseau d'abord (pour avoir la dernière version), sinon la copie en mémoire.
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(SHELL).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }

  // Bibliothèque de carte et polices : copie en mémoire d'abord, mise à jour en arrière-plan.
  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(LIBS).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
  // Tout le reste (carte, itinéraires, recherche, prix) passe directement par le réseau.
});
