/* modo offline: guarda o app no aparelho e serve mesmo sem internet */
var CACHE = "olhos-v2";
var ARQ = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ARQ); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== location.origin) return;     // fontes e afins: deixa o navegador cuidar
  if (req.mode === "navigate" || /index\.html$|\/$/.test(new URL(req.url).pathname)){
    e.respondWith(fetch(req).then(function(res){                 // app: rede primeiro, para pegar a versão nova
      var c2 = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, c2); });
      return res;
    }).catch(function(){ return caches.match(req).then(function(h){ return h || caches.match("./index.html"); }); }));
    return;
  }
  e.respondWith(
    caches.match(req).then(function(hit){
      if (hit) return hit;
      return fetch(req).then(function(res){
        var copia = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copia); });
        return res;
      }).catch(function(){ return caches.match("./index.html"); });
    })
  );
});
