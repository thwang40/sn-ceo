/* 發版時 CACHE_VERSION 要與 version.json、js/version.js 相同。 */
var CACHE_VERSION = "1.4.2";
var CACHE = "snceo-" + CACHE_VERSION;
var FILES = [
  "index.html",
  "statements.html",
  "treasure.html",
  "growth.html",
  "books.html",
  "gravity.html",
  "diagnosis.html",
  "notebook.html",
  "sources.html",
  "js/sources.js",
  "sources/img/course-dm.jpg",
  "sources/img/course-full.jpg",
  "sources/img/part01.jpg",
  "sources/img/part02.jpg",
  "sources/img/part03.jpg",
  "sources/img/part04.jpg",
  "sources/img/part05.jpg",
  "sources/img/part06.jpg",
  "sources/img/part07.jpg",
  "sources/img/book-layout.png",
  "js/stereo.js",
  "css/site.css",
  "js/version.js",
  "js/store.js",
  "js/shell.js",
  "js/quiz.js",
  "js/home.js",
  "js/statements.js",
  "js/companies.js",
  "js/treasure.js",
  "js/growth-model.js",
  "js/growth.js",
  "js/books.js",
  "js/gravity.js",
  "js/diagnosis.js",
  "js/notebook.js",
  "js/audio.js",
  "audio/manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "manifest.webmanifest"
];

self.addEventListener("install", function (event) {
  var base = new URL("./", self.location);
  var urls = FILES.map(function (file) {
    return new URL(file, base).href;
  });
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(urls).then(function () {
        return fetch(new URL("audio/manifest.json", self.location)).then(function (res) {
          if (!res.ok) return null;
          return res.json();
        }).then(function (manifest) {
          var names = manifest && manifest.files ? manifest.files : [];
          var clipUrls = names.map(function (name) {
            return new URL("audio/clips/" + name, self.location).href;
          });
          var chain = Promise.resolve();
          for (var i = 0; i < clipUrls.length; i += 25) {
            (function (batch) {
              chain = chain.then(function () {
                return cache.addAll(batch);
              });
            })(clipUrls.slice(i, i + 25));
          }
          return chain;
        });
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key !== CACHE;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/version.json")) return;
  if (event.request.method !== "GET") return;
  event.respondWith(route(event.request));
});

function route(request) {
  var cacheName = CACHE;
  if (request.mode === "navigate") {
    return fetch(request)
      .then(function (fresh) {
        if (fresh && fresh.ok) {
          var copy = fresh.clone();
          caches.open(cacheName).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return fresh;
      })
      .catch(function () {
        return caches.match(request).then(function (cached) {
          if (cached) return cached;
          return caches.match(new URL("index.html", self.location));
        });
      });
  }
  return caches.match(request).then(function (cached) {
    if (cached) return cached;
    return fetch(request).then(function (fresh) {
      if (fresh && fresh.ok) {
        var copy = fresh.clone();
        caches.open(cacheName).then(function (cache) {
          cache.put(request, copy);
        });
      }
      return fresh;
    });
  });
}
