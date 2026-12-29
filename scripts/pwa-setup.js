const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const assetsDir = path.join(__dirname, '..', 'attached_assets');

// Percorso base del sito (su GitHub Pages l'app sta in /my-mmo)
const base = require('../app.json').expo.experiments?.baseUrl ?? '';

// 1. Inject manifest link + SW registration into index.html
const indexPath = path.join(distDir, 'index.html');

const headInject = `
  <link rel="manifest" href="${base}/manifest.json">
  <meta name="theme-color" content="#D4AF37">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Mythalia">
  <link rel="apple-touch-icon" href="${base}/icons/icon-512.png">
  <script>
    // Conserva l'invito di installazione di Chrome per il pulsante "Installa l'app"
    window.addEventListener('beforeinstallprompt', function(e) {
      window.__invitoInstallazione = e;
    });
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function() {
        navigator.serviceWorker.register('${base}/sw.js').catch(function(e) {
          console.warn('SW registration failed:', e);
        });
      });
    }
  </script>`;

// Aggiunge manifest e service worker a tutte le pagine, non solo alla prima:
// senza manifest Chrome non propone l'installazione
function preparaPagine(cartella) {
  for (const voce of fs.readdirSync(cartella, { withFileTypes: true })) {
    const pieno = path.join(cartella, voce.name);
    if (voce.isDirectory()) { preparaPagine(pieno); continue; }
    if (!voce.name.endsWith('.html')) continue;
    const pagina = fs.readFileSync(pieno, 'utf-8');
    if (pagina.includes('rel="manifest"')) continue;
    fs.writeFileSync(pieno, pagina.replace('</head>', headInject + '\n</head>'));
  }
}
preparaPagine(distDir);
console.log('✓ Manifest e service worker in tutte le pagine');

// 2. Copy icons
const iconsDir = path.join(distDir, 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

fs.copyFileSync(
  path.join(assetsDir, 'icon-192.png'),
  path.join(iconsDir, 'icon-192.png')
);
fs.copyFileSync(
  path.join(assetsDir, 'icon-512.png'),
  path.join(iconsDir, 'icon-512.png')
);
fs.copyFileSync(
  path.join(assetsDir, 'icon-maskable-512.png'),
  path.join(iconsDir, 'icon-maskable-512.png')
);
console.log('✓ Icons copied to dist/icons/');

// 3. Write manifest.json
const manifest = {
  name: 'Mythalia - Cronache del Destino',
  short_name: 'Mythalia',
  description: 'RPG browser game - esplora, combatti, commercia',
  id: `${base}/`,
  lang: 'it',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  background_color: '#0A0A0A',
  theme_color: '#D4AF37',
  orientation: 'portrait',
  icons: [
    {
      src: `${base}/icons/icon-192.png`,
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any'
    },
    {
      src: `${base}/icons/icon-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any'
    },
    {
      src: `${base}/icons/icon-maskable-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable'
    }
  ]
};
fs.writeFileSync(
  path.join(distDir, 'manifest.json'),
  JSON.stringify(manifest, null, 2)
);
console.log('✓ manifest.json created');

// 4. Write service worker
const sw = `const CACHE = 'mythalia-v3';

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
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('${base}/')));
  }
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
