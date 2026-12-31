const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const assetsDir = path.join(__dirname, '..', 'attached_assets');

// Percorso base del sito (su GitHub Pages l'app sta in /my-mmo)
const base = require('../app.json').expo.experiments?.baseUrl ?? '';

// Colore di fondo delle icone: schermata di Android, prima pagina e icona devono combaciare
const SFONDO = '#07070C';

// 1. Inject manifest link + SW registration into index.html
const indexPath = path.join(distDir, 'index.html');

const headInject = `
  <style>
    html, body { touch-action: pan-x pan-y; background: ${SFONDO}; }
    #avvio { position: fixed; inset: 0; z-index: 99999; display: flex; align-items: center; justify-content: center; background: ${SFONDO}; pointer-events: none; transition: opacity .25s; }
    #avvio img { width: 230px; height: 230px; }
    @media (orientation: landscape) and (max-height: 500px) { #avvio img { width: 130px; height: 130px; } }
  </style>
  <link rel="manifest" href="${base}/manifest.webmanifest">
  <meta name="theme-color" content="${SFONDO}">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Alyseum">
  <link rel="icon" type="image/png" href="${base}/icons/alyseum-192.png">
  <link rel="apple-touch-icon" href="${base}/icons/alyseum-192.png">
  <script>
    // Blocca lo zoom della pagina con due dita su iPhone, dove le altre impostazioni non bastano
    document.addEventListener('gesturestart', function(e) { e.preventDefault(); });
    // Conserva l'invito di installazione di Chrome per il pulsante "Installa l'app"
    window.addEventListener('beforeinstallprompt', function(e) {
      window.__invitoInstallazione = e;
      window.dispatchEvent(new Event('invito-installazione'));
    });
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function() {
        navigator.serviceWorker.register('${base}/sw.js').catch(function(e) {
          console.warn('SW registration failed:', e);
        });
      });
    }
  </script>`;

// Logo mostrato dal primo istante, prima che il gioco sia scaricato. L'immagine è dentro la pagina, così non va attesa.
// La toglie lib/avvio.ts quando la prima schermata è pronta; dopo 12 secondi si toglie comunque
const logoAvvio = fs.readFileSync(path.join(assetsDir, 'icona', 'avvio.webp')).toString('base64');
const schermataAvvio = `<div id="avvio"><img alt="Alyseum" src="data:image/webp;base64,${logoAvvio}"></div>
<script>setTimeout(function() { var a = document.getElementById('avvio'); if (a) a.remove(); }, 12000);</script>`;

// Impostazione della pagina che vieta lo zoom con due dita: il gioco si usa come un'app, non come un sito
// (la mappa ha un suo zoom e non ne risente)
const senzaZoom = '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, shrink-to-fit=no">';

// Aggiunge titolo, manifest, service worker e logo di avvio a tutte le pagine, non solo alla prima:
// senza manifest Chrome non propone l'installazione
function preparaPagine(cartella) {
  for (const voce of fs.readdirSync(cartella, { withFileTypes: true })) {
    const pieno = path.join(cartella, voce.name);
    if (voce.isDirectory()) { preparaPagine(pieno); continue; }
    if (!voce.name.endsWith('.html')) continue;
    const pagina = fs.readFileSync(pieno, 'utf-8');
    if (pagina.includes('rel="manifest"')) continue;
    fs.writeFileSync(pieno, pagina.replace(/<meta name="viewport"[^>]*>/, senzaZoom)
      .replace(/<title[^>]*>\s*<\/title>/, '<title data-rh="true">Alyseum</title>').replace('</head>', headInject + '\n</head>')
      .replace('<body>', '<body>' + schermataAvvio));
  }
}
preparaPagine(distDir);
console.log('✓ Manifest e service worker in tutte le pagine');

// 2. Copy icons
const iconsDir = path.join(distDir, 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

for (const nome of ['alyseum-192.png', 'alyseum-512.png', 'alyseum-tondo-192.png', 'alyseum-tondo-512.png']) {
  fs.copyFileSync(path.join(assetsDir, 'icona', nome), path.join(iconsDir, nome));
}
console.log('✓ Icons copied to dist/icons/');

// 3. Write manifest.json
const manifest = {
  name: 'Alyseum - Cronache del Destino',
  short_name: 'Alyseum',
  description: 'RPG browser game - esplora, combatti, commercia',
  id: `${base}/`,
  lang: 'it',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  background_color: SFONDO,
  theme_color: SFONDO,
  orientation: 'portrait', // in orizzontale si passa solo dal menu di gioco (src/rotazione.ts)
  icons: ['any', 'maskable'].flatMap((purpose) =>
    [192, 512].map((n) => ({
      src: `${base}/icons/alyseum-${purpose === 'maskable' ? 'tondo-' : ''}${n}.png`,
      sizes: `${n}x${n}`,
      type: 'image/png',
      purpose
    }))
  )
};
// manifest.json resta per chi ha ancora in memoria una pagina vecchia
for (const nome of ['manifest.webmanifest', 'manifest.json']) {
  fs.writeFileSync(path.join(distDir, nome), JSON.stringify(manifest, null, 2));
}
console.log('✓ Manifest creato');

// 4. Write service worker
const sw = `const CACHE = 'mythalia-v6';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['${base}/'])));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('mythalia-') && k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Solo i file del gioco: Supabase va sempre in rete
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('${base}/')) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('${base}/') : Response.error())))
  );
});
`;
fs.writeFileSync(path.join(distDir, 'sw.js'), sw);
console.log('✓ sw.js created');

// 5. Pagina 404 di GitHub Pages: apre comunque l'app sui percorsi interni
fs.copyFileSync(indexPath, path.join(distDir, '404.html'));
// Impedisce a GitHub Pages di ignorare la cartella _expo
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
console.log('✓ 404.html created');

console.log('\nPWA setup complete!');
