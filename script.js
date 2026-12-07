/* ============================================================
   DARK IBRAHIM — portfolio v5
   Vanilla JS only: looping hero
   terminal, mobile nav, project filter, footer year,
   scroll progress, anonymous view counter and optional
   star ratings (Abacus counter API, no cookies).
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
        { t: "out", s: "29 tools — all on GitHub" },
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
        { t: "hl",  s: "29 tools — all on GitHub" }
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
      var label = "Skills";
      var hideLabel = "Hide Skills";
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
          ? "Showing all 29 tools"
          : "Showing " + shown + " of 29 tools — " + labels[filter];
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

  /* ---- Anonymous views + optional star ratings ----
     Static GitHub Pages has no database, so counts live in
     the free Abacus counter API (no account, no cookies).
     Views: one count per browser session, split by the
     Asia/Dhaka date so "Today" resets at Bangladesh midnight.
     Ratings: one 1-5 star vote per tool/PDF per device
     (localStorage), stored as one counter per star value.
     A tool and its PDF share the same rating pool.
     Downloads are never blocked: the rating popup only
     appears after a PDF download has already started,
     and only once per session if dismissed.
     Counting/rating only happens on the live hostname so
     local previews never inflate the numbers. ---- */
  (function viewsAndRatings() {
    var API = "https://abacus.jasoncameron.dev";
    var NS = "darkibrahim193-tech-github-io";
    var isLive = location.hostname === "darkibrahim193-tech.github.io";

    function storageGet(store, key) {
      try { return window[store].getItem(key); } catch (e) { return null; }
    }
    function storageSet(store, key, value) {
      try { window[store].setItem(key, value); } catch (e) { /* private mode */ }
    }

    /* JSONP transport: some mobile in-app browsers block the
       cross-origin fetch response even though the counter was
       incremented server-side, which left the footer showing
       dashes. A script-tag callback reads the value reliably.
       Hits go straight to JSONP so a blocked fetch can never
       double-count; reads try fetch first, then JSONP. */
    var cbSeq = 0;
    function counterJsonp(action, key) {
      return new Promise(function (resolve, reject) {
        var name = "diCounterCb" + (++cbSeq) + "_" +
          Math.floor(Math.random() * 1e9);
        var script = document.createElement("script");
        var timer = setTimeout(function () {
          cleanup();
          reject(new Error("counter timeout"));
        }, 8000);
        function cleanup() {
          clearTimeout(timer);
          try { delete window[name]; } catch (e) { window[name] = undefined; }
          if (script.parentNode) script.parentNode.removeChild(script);
        }
        window[name] = function (d) {
          cleanup();
          resolve(Number(d && d.value) || 0);
        };
        script.onerror = function () {
          cleanup();
          /* A missing counter reads as 0 (rating buckets start
             empty); a failed hit is a real error. */
          if (action === "get") resolve(0);
          else reject(new Error("counter load failed"));
        };
        script.src = API + "/" + action + "/" + NS + "/" + key +
          "?callback=" + name;
        (document.head || document.body).appendChild(script);
      });
    }

    function counter(action, key) {
      if (action === "hit" || !("fetch" in window)) {
        return counterJsonp(action, key);
      }
      var ctrl = ("AbortController" in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 5000) : null;
      var opts = { cache: "no-store" };
      if (ctrl) opts.signal = ctrl.signal;
      return fetch(API + "/" + action + "/" + NS + "/" + key, opts)
        .then(function (r) {
          if (timer) clearTimeout(timer);
          if (r.status === 404) return { value: 0 };
          if (!r.ok) throw new Error("counter " + r.status);
          return r.json();
        })
        .then(function (d) { return Number(d.value) || 0; })
        .catch(function () { return counterJsonp(action, key); });
    }

    function dhakaDate() {
      try {
        var s = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit"
        }).format(new Date());
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      } catch (e) { /* fall through */ }
      return new Date().toISOString().slice(0, 10);
    }

    function fmt(n) { return n.toLocaleString("en-US"); }

    /* Views (today + total) in the footer. */
    var todayEl = document.getElementById("viewsToday");
    var totalEl = document.getElementById("viewsTotal");
    if (todayEl && totalEl) {
      var counted = storageGet("sessionStorage", "di-view-counted") === "1";
      var action = (isLive && !counted) ? "hit" : "get";
      Promise.all([
        counter(action, "views-" + dhakaDate()),
        counter(action, "views-total")
      ]).then(function (values) {
        todayEl.textContent = fmt(values[0]);
        totalEl.textContent = fmt(values[1]);
        if (action === "hit") storageSet("sessionStorage", "di-view-counted", "1");
      }).catch(function () {
        todayEl.textContent = "—";
        totalEl.textContent = "—";
      });
    }

    /* Average rating from the five star-value counters. */
    function fetchAverage(slug) {
      return Promise.all([1, 2, 3, 4, 5].map(function (stars) {
        return counter("get", "rating-" + slug + "-" + stars);
      })).then(function (counts) {
        var total = 0, sum = 0;
        counts.forEach(function (c, i) { total += c; sum += c * (i + 1); });
        return { count: total, average: total ? sum / total : 0 };
      });
    }

    function paintFooterRating() {
      var avgEl = document.getElementById("ratingAverage");
      var countEl = document.getElementById("ratingCount");
      if (!avgEl || !countEl) return;
      fetchAverage("global").then(function (r) {
        avgEl.textContent = r.count ? r.average.toFixed(1) + " / 5" : "—";
        countEl.textContent = fmt(r.count);
      }).catch(function () { /* keep placeholders */ });
    }
    paintFooterRating();

    /* Star widgets beside every tool and every PDF. */
    var widgetsBySlug = {};

    function storedRating(slug) {
      var v = parseInt(storageGet("localStorage", "di-rating-" + slug), 10);
      return (v >= 1 && v <= 5) ? v : 0;
    }

    function paintWidget(widget, value) {
      widget.buttons.forEach(function (btn, i) {
        btn.classList.toggle("is-filled", i < value);
      });
    }

    function setSlugLabel(slug, text) {
      (widgetsBySlug[slug] || []).forEach(function (w) {
        w.label.textContent = text;
      });
    }

    /* First tap selects a star value (tap another star to
       change it); tapping the same star again confirms and
       only then is the rating saved. This stops an accidental
       1-star tap from locking the other four stars. */
    var pendingRatings = {};

    function selectRating(slug, value) {
      pendingRatings[slug] = value;
      (widgetsBySlug[slug] || []).forEach(function (w) {
        paintWidget(w, value);
      });
      setSlugLabel(slug, "You selected " + value +
        "★ — tap the same star again to confirm, or tap another star to change");
      if (popupTimer) {
        clearTimeout(popupTimer);
        popupTimer = setTimeout(closePopup, 20000);
      }
    }

    function rate(slug, value) {
      if (storedRating(slug)) return;
      delete pendingRatings[slug];
      if (!isLive) {
        setSlugLabel(slug, "Rating works on the live website");
        return;
      }
      (widgetsBySlug[slug] || []).forEach(function (w) {
        w.buttons.forEach(function (b) { b.disabled = true; });
        paintWidget(w, value);
      });
      setSlugLabel(slug, "Saving your rating…");
      Promise.all([
        counter("hit", "rating-" + slug + "-" + value),
        counter("hit", "rating-global-" + value)
      ]).then(function () {
        storageSet("localStorage", "di-rating-" + slug, String(value));
        setSlugLabel(slug, "Thanks! You rated " + value + "★");
        fetchAverage(slug).then(function (r) {
          if (r.count) {
            setSlugLabel(slug, "Thanks! Average " + r.average.toFixed(1) +
              "★ (" + fmt(r.count) + (r.count === 1 ? " rating)" : " ratings)"));
          }
        }).catch(function () { /* thanks label stays */ });
        paintFooterRating();
        setTimeout(closePopup, 1400);
      }).catch(function () {
        pendingRatings[slug] = value;
        (widgetsBySlug[slug] || []).forEach(function (w) {
          w.buttons.forEach(function (b) { b.disabled = false; });
          paintWidget(w, value);
        });
        setSlugLabel(slug, "Could not save rating — tap the same star again to retry");
      });
    }

    function createWidget(slug, title, kind) {
      var wrap = document.createElement("div");
      wrap.className = "star-rating";
      wrap.setAttribute("data-rating-slug", slug);

      var stars = document.createElement("span");
      stars.className = "stars";
      stars.setAttribute("role", "group");
      stars.setAttribute("aria-label", "Rate " + title);

      var label = document.createElement("span");
      label.className = "star-label";

      var widget = { wrap: wrap, label: label, buttons: [] };
      var mine = storedRating(slug);

      [1, 2, 3, 4, 5].forEach(function (value) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "star-btn";
        btn.textContent = "★";
        btn.setAttribute("aria-label",
          "Rate " + title + " " + value + (value === 1 ? " star" : " stars"));
        if (mine) btn.disabled = true;
        btn.addEventListener("mouseenter", function () {
          if (!storedRating(slug)) paintWidget(widget, value);
        });
        btn.addEventListener("mouseleave", function () {
          paintWidget(widget, storedRating(slug) || pendingRatings[slug] || 0);
        });
        btn.addEventListener("click", function () {
          if (storedRating(slug)) return;
          if (pendingRatings[slug] === value) rate(slug, value);
          else selectRating(slug, value);
        });
        stars.appendChild(btn);
        widget.buttons.push(btn);
      });

      label.textContent = mine
        ? "Your rating: " + mine + "★ — thanks!"
        : (kind === "pdf" ? "Rate this PDF (optional)" : "Rate this tool (optional)");
      paintWidget(widget, mine);

      wrap.appendChild(stars);
      wrap.appendChild(label);
      (widgetsBySlug[slug] = widgetsBySlug[slug] || []).push(widget);
      return wrap;
    }

    function rowSlugAndTitle(row) {
      var link = row.querySelector('a[href$=".pdf"]');
      if (!link) return null;
      var m = (link.getAttribute("href") || "").match(/pdfs\/([^\/]+)\.pdf$/);
      if (!m) return null;
      var slug = m[1].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      var h3 = row.querySelector("h3");
      var title = slug;
      if (h3) {
        title = (h3.firstChild && h3.firstChild.nodeType === 3)
          ? h3.firstChild.textContent.trim()
          : h3.textContent.trim();
      }
      return { slug: slug, title: title };
    }

    [["#projects .project-row", "tool"], ["#pdf-guides .project-row", "pdf"]]
      .forEach(function (pair) {
        Array.prototype.slice.call(document.querySelectorAll(pair[0]))
          .forEach(function (row) {
            var info = rowSlugAndTitle(row);
            var main = row.querySelector(".project-main");
            if (!info || !main) return;
            main.appendChild(createWidget(info.slug, info.title, pair[1]));
          });
      });

    /* Optional rating popup after a PDF download starts.
       Never blocks the download; once per session at most,
       and never for a tool/PDF this device already rated. */
    var popup = document.createElement("div");
    popup.className = "rating-popup";
    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-label", "Rate this PDF");
    popup.innerHTML =
      "<h4>How was this PDF?</h4>" +
      "<p class=\"rating-popup-title\"></p>" +
      "<p>Your download has started. Star rating is optional.</p>" +
      "<div class=\"rating-popup-stars\"></div>" +
      "<button type=\"button\" class=\"rating-popup-close\">No thanks</button>";
    document.body.appendChild(popup);
    var popupTimer = null;

    function closePopup() {
      popup.classList.remove("is-open");
      if (popupTimer) clearTimeout(popupTimer);
    }
    popup.querySelector(".rating-popup-close")
      .addEventListener("click", closePopup);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePopup();
    });

    function showPopup(slug, title) {
      if (storedRating(slug)) return;
      if (storageGet("sessionStorage", "di-rating-popup-shown") === "1") return;
      storageSet("sessionStorage", "di-rating-popup-shown", "1");
      popup.querySelector(".rating-popup-title").textContent = title;
      var holder = popup.querySelector(".rating-popup-stars");
      holder.innerHTML = "";
      holder.appendChild(createWidget(slug, title, "pdf"));
      popup.classList.add("is-open");
      popupTimer = setTimeout(closePopup, 15000);
    }

    document.addEventListener("click", function (e) {
      var el = e.target;
      while (el && el.tagName !== "A") el = el.parentElement;
      if (!el) return;
      var href = el.getAttribute("href") || "";
      if (!/\.pdf($|\?)/.test(href)) return;
      var row = el;
      while (row && !(row.classList && row.classList.contains("project-row"))) {
        row = row.parentElement;
      }
      if (!row) return;
      var info = rowSlugAndTitle(row);
      if (!info) return;
      /* Download proceeds untouched; popup follows shortly. */
      setTimeout(function () { showPopup(info.slug, info.title); }, 700);
    });
  })();
})();
