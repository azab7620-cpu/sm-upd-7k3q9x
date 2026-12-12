/* Soul Manga — offline shell (بيخلي التطبيق يفتح من غير نت) */
var VER = 'sm-v10';
var SHELL = ['./', './index.html', './version.json', './firebase-config.js',
  './vendor/firebase-app-compat.js', './vendor/firebase-auth-compat.js',
  './vendor/firebase-firestore-compat.js', './vendor/firebase-app-check-compat.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VER).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) {
      if (k !== VER && k !== 'sm-off') return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u;
  try { u = new URL(r.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;

  if (u.pathname.indexOf('/off/') > -1) {
    e.respondWith(caches.open('sm-off').then(function (c) { return c.match(r); })
      .then(function (m) { return m || fetch(r); }));
    return;
  }

  if (r.mode === 'navigate') {
    e.respondWith(fetch(r, { cache: 'no-store' }).then(function (res) {
      var cp = res.clone();
      caches.open(VER).then(function (c) { c.put(r, cp); });
      return res;
    }).catch(function () {
      return caches.match(r).then(function (m) { return m || caches.match('./index.html'); });
    }));
    return;
  }

  e.respondWith(caches.match(r).then(function (m) {
    if (m) return m;
    return fetch(r).then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var cp = res.clone();
        caches.open(VER).then(function (c) { c.put(r, cp); });
      }
      return res;
    });
  }));
});
