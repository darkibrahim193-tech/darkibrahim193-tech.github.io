/* ============================================================
   DARK IBRAHIM — portfolio v5
   Vanilla JS only: looping hero
   terminal, mobile nav, project filter, footer year,
   scroll progress. No frameworks, no trackers, no network calls.
   ============================================================ */
(function () {
  "use strict";

  /* ---- Runs fn once the page is ready to animate.
     markReady() runs at once on load; a safety timeout
     guarantees fn() always runs. ---- */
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

  /* ---- No opening intro (removed 2026-12-01 at MD's request:
     it delayed the site appearing). markReady() runs at once so
     the hero entrance plays immediately on load. ---- */
  markReady();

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
        { t: "out", s: "21 tools — all on GitHub" },
        { t: "cmd", s: "$ ./run --ethical-only" },
        { t: "hl",  s: "Authorized testing only. Stay safe." }
      ],
      [
        { t: "cmd", s: "$ python3 main.py" },
        { t: "out", s: "┌─[DARK IBRAHIM@ISF]─[~]" },
        { t: "out", s: "[01] IP Pinger   [11] Admin Finder" },
        { t: "out", s: "[02] Port Scanner    [12] Subdomain Finder" },
        { t: "hl",  s: "41 tools — pick one to run" }
      ],
      [
        { t: "cmd", s: "$ python3 -m pytest tests/ -v" },
        { t: "out", s: "680 passed" },
        { t: "cmd", s: "$ git clone https://github.com/darkibrahim193-tech/ssl-inspector.git" },
        { t: "out", s: "Cloning into 'ssl-inspector'..." },
        { t: "hl",  s: "21 tools — all on GitHub" }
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

  /* ---- Person skills toggles ----
     Each mentor/member card has a Skills button that shows or
     hides only that person's skill-groups. The groups start
     hidden (JS adds .is-hidden on load), so with JS disabled
     the skills stay visible. The #skills Core Skills section
     is not a .skills-toggle target and is never hidden. ---- */
  (function skillsToggles() {
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll(".skills-toggle")
    );
    if (!buttons.length) return;
    buttons.forEach(function (btn) {
      var target = document.getElementById(btn.getAttribute("data-target"));
      if (!target) return;
      var count = target.querySelectorAll(".skill").length;
      var label = "Skills (" + count + ")";
      var hideLabel = "Hide Skills (" + count + ")";
      target.classList.add("is-hidden");
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = label;
      btn.addEventListener("click", function () {
        var hidden = target.classList.toggle("is-hidden");
        btn.setAttribute("aria-expanded", hidden ? "false" : "true");
        btn.textContent = hidden ? label : hideLabel;
      });
    });
  })();

  /* ---- Project filter ---- */
  (function filter() {
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll(".filter-btn")
    );
    var rows = Array.prototype.slice.call(
      document.querySelectorAll("#projectList .project-row")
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
          ? "Showing all 21 tools"
          : "Showing " + shown + " of 21 tools — " + labels[filter];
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
