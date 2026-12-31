// Legt die Dateien der App auf dem Gerät ab, damit sie ohne Internet startet.
// Erzeugt von tool/offline_vorbereiten.py, nicht von Hand ändern.
// Die Daten der Nutzenden liegen nicht hier, siehe app/lib/dateiablage.dart.
const VORSATZ = 'wp-auswertung-app-';
const STAND = '303d9a4d8007';
const DATEIEN = [
"assets/AssetManifest.bin",
"assets/AssetManifest.bin.json",
"assets/FontManifest.json",
"assets/NOTICES",
"assets/assets/LIZENZ_pdfjs.txt",
"assets/assets/beispieldaten.json",
"assets/assets/logo.png",
"assets/assets/logo_wendepunkt.png",
"assets/assets/schriften/LIZENZ_Roboto.txt",
"assets/assets/schriften/Roboto-Bold.ttf",
"assets/assets/schriften/Roboto-Medium.ttf",
"assets/assets/schriften/Roboto-Regular.ttf",
"assets/fonts/MaterialIcons-Regular.otf",
"assets/packages/material_ui/shaders/ink_sparkle.frag",
"assets/shaders/ink_sparkle.frag",
"assets/shaders/stretch_effect.frag",
"canvaskit/canvaskit.js",
"canvaskit/canvaskit.wasm",
"canvaskit/chromium/canvaskit.js",
"canvaskit/chromium/canvaskit.wasm",
"favicon.png",
"flutter.js",
"flutter_bootstrap.js",
"icons/Icon-192.png",
"icons/Icon-512.png",
"icons/Icon-maskable-192.png",
"icons/Icon-maskable-512.png",
"icons/apple-touch-icon.png",
"./",
"main.dart.js",
"manifest.json",
"pdfjs/LICENSE.txt",
"pdfjs/pdf.min.mjs",
"pdfjs/pdf.worker.min.mjs",
"version.json"
];
// Handbuch: eigene Ablage, die eine neue Fassung der App übersteht.
const HILFE = 'wp-auswertung-hilfe';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const c = await caches.open(VORSATZ + STAND);
    // Alles oder nichts: Fehlt eine Datei, bleibt die bisherige Fassung. Der
    // Zusatz ?stand verhindert, dass ein Zwischenspeicher alte Dateien liefert.
    await Promise.all(DATEIEN.map(async (d) => {
      const antwort = await fetch(d + '?stand=' + STAND, {cache: 'reload'});
      if (!antwort.ok) throw new Error('Nicht geladen: ' + d);
      await c.put(d, antwort);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Nur eigene alte Stände löschen, auf derselben Adresse liegen andere Apps.
    for (const n of await caches.keys()) {
      if (n.startsWith(VORSATZ) && n !== VORSATZ + STAND) await caches.delete(n);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const anfrage = event.request;
  if (anfrage.method !== 'GET' || !anfrage.url.startsWith(self.registration.scope)) return;
  if (new URL(anfrage.url).pathname.includes('/hilfe/')) {
    event.respondWith(hilfe(anfrage));
    return;
  }
  const ziel = anfrage.mode === 'navigate' ? './' : anfrage;
  event.respondWith((async () => {
    const c = await caches.open(VORSATZ + STAND);
    return (await c.match(ziel, {ignoreSearch: true})) || fetch(anfrage);
  })());
});

// Immer erst beim Server nachfragen, damit ein neues Handbuch ankommt. Ohne
// Internet oder bei einem Fehler gilt die zuletzt geladene Fassung.
async function hilfe(anfrage) {
  const c = await caches.open(HILFE);
  let antwort;
  try {
    antwort = await fetch(anfrage, {cache: 'no-cache'});
    if (antwort.ok && (antwort.headers.get('content-type') || '').includes('pdf')) {
      await c.put(anfrage.url, antwort.clone());
      return antwort;
    }
  } catch (e) {
    antwort = Response.error();
  }
  return (await c.match(anfrage.url)) || antwort;
}
