/* ============================================================
   DARK IBRAHIM — portfolio v5
   Vanilla JS only: opening code-running intro, looping hero
   terminal, mobile nav, project filter, footer year,
   scroll progress. No frameworks, no trackers, no network calls.
   ============================================================ */
(function () {
  "use strict";

  /* ---- Runs fn once the page is ready to animate.
     The intro overlay dismisses and calls markReady(); if the
     intro is skipped (reduced motion) markReady runs at once.
     A safety timeout guarantees fn() always runs. ---- */
  var readyFired = false;
  function whenReady(fn) {
    if (readyFired || document.documentElement.classList.contains("site-ready")) {
      readyFired = true;
      fn();
      return;
    }
    var done = false;
    function run() {
      if (done) return;
      done = true;
      readyFired = true;
      fn();
    }
    document.addEventListener("site:ready", run, { once: true });
    setTimeout(run, 4200);
  }
  function markReady() {
    document.documentElement.classList.add("site-ready");
    document.dispatchEvent(new CustomEvent("site:ready"));
  }

  /* ---- Opening "code running" intro (JS-injected only) ----
     The overlay element is created here in JS, so with JS
     disabled it never exists and the site is fully visible.
     Real commands from the site; max ~3.5s; click or any key
     skips it. Reduced motion skips it entirely. ---- */
  (function intro() {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) { markReady(); return; }

    var overlay = document.createElement("div");
    overlay.className = "intro-overlay";
    overlay.setAttribute("aria-hidden", "true");
    var term = document.createElement("div");
    term.className = "intro-term";
    var bodyEl = document.createElement("div");
    bodyEl.className = "intro-body";
    var hint = document.createElement("p");
    hint.className = "intro-hint";
    hint.textContent = "click anywhere or press any key to skip";
    term.appendChild(bodyEl);
    term.appendChild(hint);
    overlay.appendChild(term);
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    var lines = [
      { t: "cmd", s: "$ whoami" },
      { t: "out", s: "dark_ibrahim" },
      { t: "cmd", s: "$ cat mission.txt" },
      { t: "hl",  s: "WE DEFEND, NOT DESTROY" },
      { t: "cmd", s: "$ ls ~/tools" },
      { t: "out", s: "15 tools — all on GitHub" }
    ];
    var li = 0, ci = 0, current = null, timer = null, gone = false;
    var caret = document.createElement("span");
    caret.className = "caret";

    function dismiss() {
      if (gone) return;
      gone = true;
      clearTimeout(timer);
      clearTimeout(safety);
      overlay.classList.add("intro-done");
      document.body.style.overflow = "";
      markReady();
      setTimeout(function () {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }, 500);
      document.removeEventListener("keydown", dismiss);
      overlay.removeEventListener("click", dismiss);
    }

    /* Hard cap: the intro never runs longer than ~3.5 seconds. */
    var safety = setTimeout(dismiss, 3400);
    overlay.addEventListener("click", dismiss);
    document.addEventListener("keydown", dismiss);

    function tick() {
      if (gone) return;
      if (li >= lines.length) { dismiss(); return; }
      var line = lines[li];
      if (!current) {
        current = document.createElement("div");
        current.className = line.t === "cmd" ? "cmd" : line.t === "hl" ? "hl" : "out";
        bodyEl.appendChild(current);
        bodyEl.appendChild(caret);
        ci = 0;
      }
      if (ci < line.s.length) {
        current.textContent += line.s.charAt(ci);
        bodyEl.appendChild(caret);
        ci++;
        timer = setTimeout(tick, line.t === "cmd" ? 30 : 10);
      } else {
        current = null;
        li++;
        timer = setTimeout(tick, line.t === "cmd" ? 180 : 260);
      }
    }
    setTimeout(tick, 350);
  })();

  /* ---- Hero terminal: continuous typing loop ----
     Types a snippet, shows its output, holds, then clears and
     starts the next one — forever, while the page is open.
     Pauses when the tab is hidden; reduced motion shows a
     static final state instead. ---- */
  (function terminal() {
    var snippets = [
      [
        { t: "cmd", s: "$ whoami" },
        { t: "out", s: "dark_ibrahim" },
        { t: "cmd", s: "$ cat mission.txt" },
        { t: "hl",  s: "WE DEFEND, NOT DESTROY" },
        { t: "cmd", s: "$ ls ~/tools" },
        { t: "out", s: "ssl-inspector  dark-jwt-inspector  isf" },
        { t: "out", s: "phish-guard  base64-toolkit  recon-suite  …" },
        { t: "out", s: "15 tools — all on GitHub" },
        { t: "cmd", s: "$ ./run --ethical-only" },
        { t: "hl",  s: "Authorized testing only. Stay safe." }
      ],
      [
        { t: "cmd", s: "$ python3 main.py" },
        { t: "out", s: "┌─[DARK IBRAHIM@ISF]─[~]" },
        { t: "out", s: "[01] Port Scanner   [11] IP Tracker" },
        { t: "out", s: "[02] DNS Lookup    [12] My IP Info" },
        { t: "hl",  s: "20 modules — pick one to run" }
      ],
      [
        { t: "cmd", s: "$ python3 -m pytest tests/ -v" },
        { t: "out", s: "49 passed" },
        { t: "cmd", s: "$ git clone https://github.com/darkibrahim193-tech/ssl-inspector.git" },
        { t: "out", s: "Cloning into 'ssl-inspector'..." },
        { t: "hl",  s: "15 tools — all on GitHub" }
      ]
    ];
    var body = document.getElementById("termBody");
    if (!body) return;

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      /* Static final state: first snippet, fully typed, no loop. */
      body.textContent = snippets[0].map(function (l) { return l.s; }).join("\n");
      return;
    }

    var si = 0, li = 0, ci = 0, current = null, caret = null, timer = null, started = false;

    function schedule(fn, ms) {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    }
    function showCaret() {
      if (caret) return;
      caret = document.createElement("span");
      caret.className = "caret";
      body.appendChild(caret);
    }
    function clearCurrent() {
      body.innerHTML = "";
      current = null;
      caret = null;
    }
    function tick() {
      if (document.hidden) return; /* paused while tab is hidden */
      var lines = snippets[si];
      if (li >= lines.length) {
        showCaret();
        si = (si + 1) % snippets.length;
        li = 0;
        schedule(function () { clearCurrent(); tick(); }, 2100);
        return;
      }
      var line = lines[li];
      if (!current) {
        current = document.createElement("div");
        current.className = line.t === "cmd" ? "cmd" : line.t === "hl" ? "hl" : "out";
        body.appendChild(current);
        ci = 0;
      }
      if (ci < line.s.length) {
        current.textContent += line.s.charAt(ci);
        ci++;
        schedule(tick, line.t === "cmd" ? 34 : 12);
      } else {
        current = null;
        li++;
        schedule(tick, line.t === "cmd" ? 260 : 420);
      }
    }
    function start() {
      if (started) return;
      started = true;
      schedule(tick, 400);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        clearTimeout(timer);
      } else {
        schedule(tick, 500);
      }
    });
    whenReady(start);
  })();

  /* ---- Mobile nav toggle ---- */
  (function nav() {
    var btn = document.getElementById("navToggle");
    var menu = document.getElementById("navMenu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "✕" : "☰";
    });
    menu.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "☰";
      }
    });
  })();

  /* ---- Project filter ---- */
  (function filter() {
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll(".filter-btn")
    );
    var rows = Array.prototype.slice.call(
      document.querySelectorAll(".project-row")
    );
    var status = document.getElementById("filterStatus");
    if (!buttons.length || !rows.length) return;

    var labels = {
      all: "all",
      web: "Web and API",
      recon: "Recon and OSINT",
      network: "Network",
      utilities: "Utilities"
    };

    function apply(filter) {
      var shown = 0;
      rows.forEach(function (row) {
        var match = filter === "all" || row.getAttribute("data-category") === filter;
        row.hidden = !match;
        if (match) {
          shown++;
          /* Restart the reveal animation for freshly shown rows. */
          row.classList.remove("row-in");
          void row.offsetWidth;
          row.classList.add("row-in");
        }
      });
      buttons.forEach(function (btn) {
        var active = btn.getAttribute("data-filter") === filter;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (status) {
        status.textContent = filter === "all"
          ? "Showing all 15 tools"
          : "Showing " + shown + " of 15 tools — " + labels[filter];
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-filter"));
      });
    });
  })();

  /* ---- Footer year ---- */
  (function year() {
    var el = document.getElementById("year");
    if (el) el.textContent = new Date().getFullYear();
  })();

  /* ---- Scroll progress bar ---- */
  (function progress() {
    var bar = document.getElementById("scrollProgress");
    if (!bar) return;
    function onScroll() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  })();
})();
