/* DARK IBRAHIM — service worker v2 (Phase 12)
   Strategies:
   - Navigations/HTML: NETWORK-FIRST (updates first), cached copy or
     offline.html only when offline.
   - CSS/JS/manifest: NETWORK-FIRST (a versioned ?v= URL must never be
     answered with an older cached copy), cache only as offline fallback.
   - Images: cache-first with an entry cap.
   - NEVER cached: admin/, data/, PDFs, cross-origin (incl. api.github.com),
     non-GET. No private/sensitive content is stored.
   - Install precaches the app shell; each file is added individually so one
     missing optional asset can never break installation.
   - Updates activate immediately (skipWaiting + clients.claim) so a CSS/JS
     fix reaches visitors on the next load instead of waiting for a tap. */
"use strict";

var CACHE_VERSION = "v7";
var CACHE_NAME = "dark-ibrahim-" + CACHE_VERSION;
var OFFLINE_URL = "offline.html";
var IMAGE_LIMIT = 60;
var PRECACHE = [
  "./",
  "index.html",
  OFFLINE_URL,
  "style.css",
  "script.js",
  "pwa-register.js",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png",
  "assets/official-logo-192.jpg",
  "assets/official-logo-480.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(url).catch(function () { /* optional asset missing: skip */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE_NAME ? undefined : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isNeverCache(url) {
  return /(^|\/)(admin|data)(\/|$)/.test(url.pathname) ||
         /\.pdf($|\?)/i.test(url.pathname + url.search);
}

function trimCache(cache, limit) {
  return cache.keys().then(function (keys) {
    var images = keys.filter(function (req) {
      return /\.(png|jpe?g|webp|svg|gif|ico)($|\?)/i.test(req.url);
    });
    var excess = images.length - limit;
    if (excess <= 0) return undefined;
    return Promise.all(images.slice(0, excess).map(function (req) {
      return cache.delete(req);
    }));
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isNeverCache(url)) return;

  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match("index.html", { ignoreSearch: true })
            .then(function (home) { return home || caches.match(OFFLINE_URL); });
        });
      })
    );
    return;
  }

  var isImage = request.destination === "image" ||
    /\.(png|jpe?g|webp|svg|gif|ico)($|\?)/i.test(url.pathname + url.search);

  if (isImage) {
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy).then(function () { trimCache(cache, IMAGE_LIMIT); });
            });
          }
          return response;
        });
      })
    );
    return;
  }

  /* CSS/JS/manifest: network-first, exact URL (query string matters).
     Serving a cached older stylesheet here previously hid live design
     updates behind the ?v= cache-buster. */
  event.respondWith(
    fetch(request).then(function (response) {
      if (response && response.ok) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
      }
      return response;
    }).catch(function () {
      return caches.match(request).then(function (cached) {
        return cached || caches.match(request, { ignoreSearch: true });
      });
    })
  );
});
