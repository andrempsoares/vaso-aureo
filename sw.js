// Áurea Calc by Marcupim: guarda as páginas no iPhone para funcionar sem internet.
const CACHE = 'aurea-calc-v9';
const FILES = ['./', './index.html', './vasos.html', './bowl.html', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png', './marcupim.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cada página vem da internet quando há rede (para pegar versões novas na hora),
// com até 3 segundos de espera; sem rede, vem do que está guardado.
// O resto responde do que está guardado e atualiza em segundo plano.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async cache => {
      const url = new URL(req.url); url.search = ''; url.hash = '';
      const key = url.pathname.endsWith('/') ? new URL('./index.html', url).href : url.href;
      const saved = await cache.match(key) || await cache.match('./index.html');
      const net = fetch(req).then(res => {
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      });
      const wait = new Promise(r => setTimeout(() => r(null), 3000));
      try { return (await Promise.race([net, wait])) || saved || await net; }
      catch (x) { return saved || Response.error(); }
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, {ignoreSearch: true});
    const net = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
