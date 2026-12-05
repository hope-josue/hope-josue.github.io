/* Mode hors connexion du check-in — Mariage Hope & Josué
   Ne concerne QUE checkin.html (le faire-part et l'espace mariés ne sont pas touchés). */
var CACHE = 'hj-checkin-v1';
var PAGE = './checkin.html';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(PAGE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('hj-checkin-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // La page du check-in (avec ou sans ?q=…) : réseau d'abord (3 s max), sinon la copie enregistrée
  if (req.mode === 'navigate' || url.pathname.endsWith('/checkin.html')) {
    e.respondWith(new Promise(function (resolve) {
      var fini = false;
      var secours = function () { if (fini) return; fini = true; caches.open(CACHE).then(function (c) { return c.match(PAGE, { ignoreSearch: true }); }).then(function (r) { resolve(r || Response.error()); }); };
      var t = setTimeout(secours, 3000);
      fetch(req).then(function (r) {
        if (fini) return; clearTimeout(t); fini = true;
        if (r && r.ok) caches.open(CACHE).then(function (c) { c.put(PAGE, r.clone()); });
        resolve(r);
      }).catch(function () { clearTimeout(t); secours(); });
    }));
    return;
  }

  // Polices Google : copie enregistrée d'abord, sinon réseau (et on garde une copie)
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (r) { c.put(req, r.clone()); return r; });
      });
    }));
  }
});
