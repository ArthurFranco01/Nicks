// Nicks: guarda o app e as bibliotecas para funcionar offline.
const CACHE = 'nicks-v118';
// bibliotecas do leitor (CBR, CBZ, PDF): ficam num cache próprio que não é apagado a cada versão, para ler sem internet
const LIBS = 'nicks-libs';
const LIBLIST = ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako_inflate.min.js',
  'https://cdn.jsdelivr.net/npm/unrarit@0.0.6/dist/unrarit.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js'];
const CDN = /^(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.gstatic\.com)$/;
const SHELL = ['./', './index.html', './icons/icon-96.png', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-any-192.png', './icons/icon-any-512.png', './img/nick-voando.png', './img/nick-detetive.png', './img/nick-guia.png', './img/nick-campeao.png', './img/home-e.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
  caches.open(LIBS).then(c => Promise.all(LIBLIST.map(u => c.match(u).then(h => h || fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r))).catch(() => {}))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== LIBS).map(k => caches.delete(k))))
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
    // internet fraca: se a rede não responder em 4 s, abre a cópia guardada (o app funciona sem internet)
    const rede = fetch(fresh, { cache: 'no-store' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    });
    const guardada = new Promise(r => setTimeout(r, 4000)).then(() => caches.match('./index.html'));
    e.respondWith(Promise.race([rede.catch(() => caches.match('./index.html')), guardada.then(h => h || rede)]).then(r => r || rede));
    return;
  }
  // Google (Drive, login, ponte): sempre direto da rede, nunca do cache. Antes isso fazia cada aparelho ler uma lista velha.
  const host = new URL(req.url).hostname;
  if (CDN.test(host)) {
    e.respondWith(caches.open(LIBS).then(c => c.match(req, { ignoreVary: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }))));
    return;
  }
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
