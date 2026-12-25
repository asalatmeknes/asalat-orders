/* Asalat Orders — the client's page on his phone (23/12): it opens without a connection, and shows his reminders.
   Its own worker, for the folder t/ only: it has nothing to do with the app of the workshop. */
const C = 'asalat-t-20261225160933';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.add('./')).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('asalat-t-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
/* 25/12: always asks whether the page has changed, so a new version shows at the next opening and not ten minutes later */
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => caches.match('./').then(m => m || Response.error()))); });
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  const say = n => fetch(d.a.u, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ cack: d.a.i, t: d.a.t, e: d.a.e }) }).catch(() => n ? new Promise(r => setTimeout(r, 3000)).then(() => say(n - 1)) : 0);
  e.waitUntil(Promise.all([d.a && d.a.u ? say(1) : 0, self.registration.showNotification(d.title || 'أصالة مكناس', { body: d.body || '', tag: d.tag || undefined, dir: 'rtl', lang: 'ar', icon: '../icons/icon-192.png', badge: '../icons/favicon-32.png', data: { url: d.url || '' } })]));
});
self.addEventListener('notificationclick', e => { e.notification.close(); const url = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope)); if (c) { c.postMessage({ type: 'open', url }); return c.focus(); } return self.clients.openWindow(self.registration.scope + url); })); });
