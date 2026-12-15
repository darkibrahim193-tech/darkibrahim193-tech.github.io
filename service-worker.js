/* DARK IBRAHIM — service worker
   Strategy (updates first, offline second):
   - HTML / navigations: NETWORK-FIRST, so a newly published website
     is always shown when online. Cached copy is only an offline fallback.
   - Same-origin static assets (css/js/images/fonts): stale-while-revalidate.
   - PDF guides are NEVER cached.
   - Cross-origin requests are left completely alone.
   Bump CACHE_VERSION whenever this file's logic changes. */
"use strict";

var CACHE_VERSION = "v1";
var CACHE_NAME = "dark-ibrahim-" + CACHE_VERSION;
var OFFLINE_URL = "offline.html";
var PRECACHE = [
  OFFLINE_URL,
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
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

function isPdf(url) {
  return /\.pdf($|\?)/i.test(url.pathname + url.search);
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // cross-origin: untouched
  if (isPdf(url)) return; // never cache PDF guides

  // Navigations / HTML: network-first so website updates appear immediately.
  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      fetch(request).then(function (response) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(request, copy);
        });
        return response;
      }).catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match(OFFLINE_URL);
        });
      })
    );
    return;
  }

  // Static assets: serve cache fast, refresh in the background.
  event.respondWith(
    caches.match(request).then(function (cached) {
      var network = fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
