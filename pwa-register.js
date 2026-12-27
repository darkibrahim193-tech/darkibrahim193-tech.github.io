/* DARK IBRAHIM — PWA registration, install prompt, update prompt.
   Enhancement only: the site works fully without it. Never forces a
   reload, never claims install success before the browser confirms. */
(function () {
  "use strict";

  var DISMISS_KEY = "di-install-dismissed-until";
  var DISMISS_DAYS = 14;
  var deferredPrompt = null;
  var refreshing = false;

  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }
  function installCard() { return document.getElementById("installCard"); }
  function installBtn() { return document.getElementById("installAppBtn"); }
  function installNote() { return document.getElementById("installNote"); }

  function dismissed() {
    try {
      var until = parseInt(window.localStorage.getItem(DISMISS_KEY) || "0", 10);
      return until > Date.now();
    } catch (e) { return false; }
  }

  function showInstallUI() {
    var card = installCard();
    if (!card || isStandalone()) return;
    card.hidden = false;
    var btn = installBtn();
    if (btn) btn.hidden = !deferredPrompt;
    var note = installNote();
    if (note) {
      note.textContent = deferredPrompt
        ? "Install this site as an app for quick access and offline viewing of cached pages."
        : "To install: open your browser menu and choose \u201CAdd to Home screen\u201D / \u201CInstall app\u201D (Chrome on Android). On iPhone: Share \u2192 \u201CAdd to Home Screen\u201D.";
    }
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    if (!dismissed()) showInstallUI();
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    var card = installCard();
    if (card) card.hidden = true;
    var status = document.getElementById("installStatus");
    if (status) status.textContent = "App installed. Open DARK IBRAHIM from your home screen.";
  });

  document.addEventListener("DOMContentLoaded", function () {
    if (isStandalone()) {
      var card0 = installCard();
      if (card0) card0.hidden = true;
      return;
    }
    if (!dismissed()) showInstallUI();

    var btn = installBtn();
    if (btn) {
      btn.addEventListener("click", function () {
        if (!deferredPrompt) return;
        var promptEvent = deferredPrompt;
        deferredPrompt = null;
        promptEvent.prompt();
        promptEvent.userChoice.then(function (choice) {
          var status = document.getElementById("installStatus");
          if (status) {
            status.textContent = choice && choice.outcome === "accepted"
              ? "Installing\u2026 your browser will confirm when it is ready."
              : "Install cancelled. You can install anytime from here.";
          }
          if (!choice || choice.outcome !== "accepted") showInstallUI();
        }).catch(function () { showInstallUI(); });
      });
    }
    var dismiss = document.getElementById("installDismiss");
    if (dismiss) {
      dismiss.addEventListener("click", function () {
        try {
          window.localStorage.setItem(DISMISS_KEY,
            String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
        } catch (e) { /* private mode: dismissal just won't persist */ }
        var card = installCard();
        if (card) card.hidden = true;
      });
    }
  });

  if (!("serviceWorker" in navigator)) return;

  function showUpdatePrompt(registration) {
    var toast = document.getElementById("updateToast");
    if (!toast) return;
    toast.hidden = false;
    var refresh = document.getElementById("updateRefresh");
    var later = document.getElementById("updateLater");
    if (refresh) {
      refresh.onclick = function () {
        toast.hidden = true;
        if (registration.waiting) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      };
    }
    if (later) later.onclick = function () { toast.hidden = true; };
  }

  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener("load", function () {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("service-worker.js").then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdatePrompt(reg);
      reg.addEventListener("updatefound", function () {
        var worker = reg.installing;
        if (!worker) return;
        worker.addEventListener("statechange", function () {
          if (worker.state === "installed" && hadController) {
            showUpdatePrompt(reg);
          }
        });
      });
      if (reg.update) reg.update().catch(function () {});
    }).catch(function () { /* PWA is an enhancement */ });
  });
})();
