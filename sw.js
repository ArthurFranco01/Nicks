// Nicks: guarda o app e as bibliotecas para funcionar offline.
const CACHE = 'nicks-v111';
const SHELL = ['./', './index.html', './icons/icon-96.png', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-any-192.png', './icons/icon-any-512.png', './img/nick-voando.png', './img/nick-detetive.png', './img/nick-guia.png', './img/nick-campeao.png', './img/home-e.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Pedidos sem cache (como a checagem de atualização) vão direto para a rede.
  if (req.cache === 'no-store') return;
  // Páginas: tenta a rede primeiro (pega atualizações), cai no cache offline.
  // A página de volta do login (auth.html) precisa rodar ela mesma, nunca a estante.
  if (req.mode === 'navigate' && /\/auth\.html$/.test(new URL(req.url).pathname)) return;
  if (req.mode === 'navigate') {
    // O parâmetro na URL fura o cache da CDN do GitHub, para sempre pegar a versão mais nova.
    const fresh = new URL('./index.html?_=' + Date.now(), self.location);
    e.respondWith(fetch(fresh, { cache: 'no-store' }).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Google (Drive, login, ponte): sempre direto da rede, nunca do cache. Antes isso fazia cada aparelho ler uma lista velha.
  const host = new URL(req.url).hostname;
  if (/(^|\.)(googleapis|google|googleusercontent)\.com$/.test(host)) return;
  // O manifesto sempre vem da rede, para o Android ver as mudanças de instalação.
  if (req.url.includes('.webmanifest')) return;
  // Ícones, fontes e bibliotecas (JSZip, pdf.js, unrarit): cache primeiro.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  })));
});
