// Usa a internet quando há; sem ela, usa a cópia guardada (funciona offline após o 1º acesso)
const CACHE = "desfoco-v5";
const ARQUIVOS = ["./", "index.html", "style.css", "app.js", "calendario.js", "manifest.json", "icone-192.png", "icone-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const resposta = await fetch(e.request, { cache: "no-store" });
      if (resposta.ok) cache.put(e.request, resposta.clone());
      return resposta;
    } catch (erro) {
      const salva = await cache.match(e.request, { ignoreSearch: true });
      if (salva) return salva;
      throw erro;
    }
  })());
});
