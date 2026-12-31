/* Asalat Orders — service worker: the app opens without a connection; updates arrive on the next open. */
const V = '20261231160812';
const CACHE = 'asalat-' + V;
const CORE = ['./', './index.html', './css/app.css', './js/config.js', './js/backend.js', './js/access.js', './js/app.js', './js/update.js', './js/accpic.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('asalat-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {   // app files: network first (fresh version), cache when offline
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  } else if (CDN.test(r.url)) {         // pinned libraries and fonts: cache first
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
  }                                      // Supabase (data, files, sign-in): always network, never cached here
});

/* notifications (Web Push): show it, and open the order / follow-up when it is tapped */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  /* the phone tells the server that it arrived (reach.sql); showing it never waits for that */
  const say = n => fetch(d.a.u, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ ack: d.a.i, t: d.a.t, e: d.a.e }) }).catch(() => n ? new Promise(r => setTimeout(r, 3000)).then(() => say(n - 1)) : 0);
  e.waitUntil(Promise.all([d.a && d.a.u ? say(1) : 0, self.registration.showNotification(d.title || 'أصالة مكناس', { body: d.body || '', tag: d.tag || undefined, renotify: !!(d.tag && d.renotify), dir: d.dir || 'rtl', lang: d.lang || 'ar',
    icon: './icons/icon-192.png', badge: './icons/favicon-32.png', data: { url: d.url || '#n' } })]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '#n';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ type: 'open', url }); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + url);
  }));
});
