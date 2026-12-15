/* DARK IBRAHIM — PWA registration + install support.
   Add to the website once (see HEAD-SNIPPET.html). Safe to keep forever:
   it never blocks rendering and never forces a reload while reading. */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", function () {
    navigator.serviceWorker.register("service-worker.js").then(function (reg) {
      // Check for a newer service worker in the background.
      if (reg.update) reg.update().catch(function () {});
    }).catch(function () { /* PWA is an enhancement; site works without it */ });
  });

  // Install prompt: keep it available, show nothing automatically.
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    var btn = document.getElementById("installAppBtn");
    if (btn) {
      btn.hidden = false;
      btn.addEventListener("click", function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
      });
    }
  });
})();
