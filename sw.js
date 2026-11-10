// Guarda el sitio en el teléfono para que funcione sin internet.
// Si cambiás algún archivo del sitio, subí el número de versión para que los teléfonos lo actualicen.
const VERSION = "amu-v1";
const ARCHIVOS = [
  "./", "index.html", "verificar.html", "estilos.css", "config.js", "comun.js",
  "lib/qrcode.js", "lib/jsQR.js", "logo.svg", "icono-192.png", "icono-512.png",
  "manifest.json", "manifest-verificador.json"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // la lista de bajas va siempre a internet
  // Primero internet (para tener siempre la última versión), y si no hay conexión, la copia guardada.
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
