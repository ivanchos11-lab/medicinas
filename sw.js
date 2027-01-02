// Guarda las pantallas para que la app abra sin señal. Los datos nunca pasan por aquí.
const V = 'med-24';
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('med-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(k => k.put(e.request, c))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});

// Aviso: llega sin texto. El celular pide el mensaje al servidor de la familia con su propia clave.
self.addEventListener('push', e => e.waitUntil((async () => {
  let m = null;
  try {
    const d = await (await (await caches.open('avisos')).match('datos')).json();
    const r = await fetch(`https://script.google.com/macros/s/${d.servidor}/exec`, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ f: 'aviso', a: { p_clave: d.clave } }), credentials: 'omit', signal: AbortSignal.timeout(12000) });
    m = (await r.json()).v;
  } catch { /* sin mensaje se muestra el aviso general */ }
  await self.registration.showNotification(m?.titulo || 'Control de medicinas', { body: m?.texto || 'Hay algo pendiente. Abra la aplicación y revise el día.', icon: 'icono-192.png', tag: m?.id || 'general', renotify: true, requireInteraction: true, vibrate: [300, 150, 300], lang: 'es' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow('./'); })); });
