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

  /* ---- Editable site text (admin panel) ----
     data/site.json holds the notice banner + hero text so
     DARK IBRAHIM can change them from /admin/ without code.
     The HTML already contains the same text as a fallback:
     if the fetch fails or data is invalid, nothing changes. */
  (function siteData() {
    function setText(id, value) {
      var el = document.getElementById(id);
      if (el && typeof value === "string" && value.trim()) {
        el.textContent = value;
      }
    }
    function applyHero(hero) {
      if (!hero || typeof hero !== "object") return;
      setText("heroAvailability", hero.availability);
      setText("heroMotto", hero.motto);
      setText("heroMottoSmall", hero.mottoSmall);
      setText("heroLead", hero.lead);
      var role = document.getElementById("heroRole");
      if (role && typeof hero.role === "string" && hero.role.trim()) {
        var parts = hero.role.split(" — ");
        role.textContent = "";
        var strong = document.createElement("strong");
        strong.textContent = parts[0];
        role.appendChild(strong);
        if (parts.length > 1) {
          role.appendChild(document.createTextNode(
            " — " + parts.slice(1).join(" — ")));
        }
      }
    }
    function applyNotice(notice) {
      var banner = document.getElementById("noticeBanner");
      if (!banner || !notice || typeof notice !== "object") return;
      if (notice.enabled === false) {
        banner.style.display = "none";
        return;
      }
      banner.style.display = "";
      setText("noticeTag", notice.tag);
      var p = document.getElementById("noticeText");
      if (!p || typeof notice.text !== "string") return;
      p.textContent = "";
      if (typeof notice.strong === "string" && notice.strong.trim()) {
        var strong = document.createElement("strong");
        strong.textContent = notice.strong;
        p.appendChild(strong);
      }
      var label = (typeof notice.linkLabel === "string")
        ? notice.linkLabel : "";
      var url = (typeof notice.linkUrl === "string") ? notice.linkUrl : "";
      var at = label ? notice.text.indexOf(label) : -1;
      if (at >= 0 && /^https:\/\//.test(url)) {
        p.appendChild(document.createTextNode(notice.text.slice(0, at)));
        var a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = label;
        p.appendChild(a);
        p.appendChild(document.createTextNode(
          notice.text.slice(at + label.length)));
      } else {
        p.appendChild(document.createTextNode(notice.text));
      }
    }
    /* Tool cards under the notice (admin panel): picture, name
       and a Telegram contact button each. As many cards as he
       adds there; each hidden unless switched on with a name. */
    function applyNoticeCards(data) {
      var wrap = document.getElementById("noticeCards");
      if (!wrap || !data) return;
      var cards = Array.isArray(data.noticeCards) &&
          data.noticeCards.length
        ? data.noticeCards
        : (data.noticeCard ? [data.noticeCard] : []);
      wrap.textContent = "";
      cards.forEach(function (card) {
        if (!card || typeof card !== "object") return;
        var name = typeof card.name === "string" ? card.name.trim() : "";
        if (card.enabled !== true || !name) return;
        var el = document.createElement("article");
        el.className = "notice-card";
        var image = typeof card.image === "string"
          ? card.image.trim() : "";
        if (/^[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(image)) {
          var img = document.createElement("img");
          img.className = "notice-card-image";
          img.src = image;
          img.alt = name;
          el.appendChild(img);
        }
        var body = document.createElement("div");
        body.className = "notice-card-body";
        var badgeText = typeof card.badge === "string"
          ? card.badge.trim() : "";
        if (badgeText) {
          var badge = document.createElement("span");
          badge.className = "notice-tag";
          badge.textContent = badgeText;
          body.appendChild(badge);
        }
        var h = document.createElement("h3");
        h.textContent = name;
        body.appendChild(h);
        var descText = typeof card.description === "string"
          ? card.description.trim() : "";
        if (descText) {
          var desc = document.createElement("p");
          desc.textContent = descText;
          body.appendChild(desc);
        }
        var username = typeof card.telegramUsername === "string"
          ? card.telegramUsername.trim().replace(/^@/, "") : "";
        if (/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(username)) {
          var contact = document.createElement("a");
          contact.className = "btn btn-amber";
          contact.href = "https://t.me/" + username + "?text=" +
            encodeURIComponent("Assalamu alaikum, I want to know " +
              "about " + name + ".");
          contact.target = "_blank";
          contact.rel = "noopener";
          contact.textContent = (typeof card.contactLabel ===
            "string" && card.contactLabel.trim()
            ? card.contactLabel.trim() : "Contact on Telegram") + " ↗";
          body.appendChild(contact);
        }
        el.appendChild(body);
        wrap.appendChild(el);
      });
    }
    /* Promo codes: section stays hidden unless at least one
       code is active and unexpired. Codes are never listed —
       the visitor types a code and claims on Telegram. */
    function applyPromo(codes) {
      var section = document.getElementById("promo");
      if (!section || !Array.isArray(codes)) return;
      var now = new Date();
      var today = now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");
      var applies = { course: "Course", tool: "Tool",
        both: "Course & Tools" };
      function discountText(p) {
        return p.discountType === "percent"
          ? p.discountValue + "% off"
          : p.discountValue + " BDT off";
      }
      var usable = codes.filter(function (p) {
        return p && p.code && p.active !== false &&
          (!p.expiry || p.expiry >= today);
      });
      if (!usable.length) return;
      section.style.display = "";
      var input = document.getElementById("promoInput");
      var result = document.getElementById("promoResult");
      function check() {
        var target = (input.value || "").trim().toUpperCase()
          .replace(/\s+/g, "");
        result.textContent = "";
        if (!target) return;
        var promo = codes.filter(function (p) {
          return p && String(p.code || "").toUpperCase() === target;
        })[0];
        if (!promo || promo.active === false ||
            (promo.expiry && promo.expiry < today)) {
          var err = document.createElement("p");
          err.className = "promo-error";
          err.textContent = promo && promo.expiry &&
              promo.expiry < today
            ? "This promo code has expired."
            : "That code is not valid. Check it and try again.";
          result.appendChild(err);
          return;
        }
        var big = document.createElement("p");
        big.className = "promo-discount";
        big.textContent = discountText(promo) + " — " +
          (applies[promo.appliesTo] || "Course & Tools");
        result.appendChild(big);
        if (promo.description) {
          var desc = document.createElement("p");
          desc.textContent = promo.description;
          result.appendChild(desc);
        }
        if (promo.expiry) {
          var exp = document.createElement("p");
          exp.textContent = "Valid until " + promo.expiry + ".";
          result.appendChild(exp);
        }
        if (promo.note) {
          var note = document.createElement("p");
          note.textContent = promo.note;
          result.appendChild(note);
        }
        var claim = document.createElement("a");
        claim.className = "btn btn-amber";
        claim.target = "_blank";
        claim.rel = "noopener";
        claim.textContent = "Claim on Telegram ↗";
        claim.href = "https://t.me/Hunter_1B4H14?text=" +
          encodeURIComponent("Assalamu alaikum, I want to claim " +
            "promo code " + promo.code + " (" +
            discountText(promo) + " on " +
            (applies[promo.appliesTo] || "Course & Tools") + ").");
        result.appendChild(claim);
      }
      document.getElementById("promoApplyBtn")
        .addEventListener("click", check);
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") check();
      });
    }
    try {
      fetch("data/site.json", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data) return;
          applyHero(data.hero);
          applyNotice(data.notice);
          applyNoticeCards(data);
          applyPromo(data.promoCodes);
          if (data.texts && typeof data.texts === "object") {
            Object.keys(data.texts).forEach(function (key) {
              setText(key, data.texts[key]);
            });
          }
          if (data.design && /^#[0-9a-fA-F]{6}$/.test(
              data.design.accent || "")) {
            document.documentElement.style.setProperty(
              "--amber", data.design.accent);
          }
        })
        .catch(function () { /* fallback text stays */ });
    } catch (e) { /* fallback text stays */ }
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
        { t: "out", s: "35 tools — all on GitHub" },
        { t: "cmd", s: "$ ./run --ethical-only" },
        { t: "hl",  s: "Authorized testing only. Stay safe." }
      ],
      [
        { t: "cmd", s: "$ python3 main.py" },
        { t: "out", s: "┌─[DARK IBRAHIM@ISF]─[~]" },
        { t: "out", s: "[01] IP Pinger   [17] Admin Panel Finder" },
        { t: "out", s: "[02] Port Scanner    [18] Subdomain Finder" },
        { t: "hl",  s: "60 tools — pick one to run" }
      ],
      [
        { t: "cmd", s: "$ python3 -m pytest tests/ -v" },
        { t: "out", s: "1530 passed" },
        { t: "cmd", s: "$ git clone https://github.com/darkibrahim193-tech/ssl-inspector.git" },
        { t: "out", s: "Cloning into 'ssl-inspector'..." },
        { t: "hl",  s: "35 tools — all on GitHub" }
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

  /* ---- Tool details toggle (tap Details, like Skills) ---- */
  (function detailsToggles() {
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll(".details-toggle")
    );
    buttons.forEach(function (btn) {
      var target = document.getElementById(btn.getAttribute("data-target"));
      if (!target) return;
      target.classList.add("is-hidden");
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = "Details";
      btn.addEventListener("click", function () {
        var hidden = target.classList.toggle("is-hidden");
        btn.setAttribute("aria-expanded", hidden ? "false" : "true");
        btn.textContent = hidden ? "Details" : "Hide Details";
      });
    });
  })();

  /* ---- Project filter ---- */
  (function filter() {
    var rows = Array.prototype.slice.call(
      document.querySelectorAll("#projectList .project-row")
    );
    var status = document.getElementById("filterStatus");
    var bar = document.querySelector(".filter-bar");
    if (!bar || !rows.length) return;

    var labels = {
      all: "all",
      web: "Web and API",
      recon: "Recon and OSINT",
      network: "Network",
      utilities: "Utilities",
      other: "Other Tools"
    };
    /* Custom categories named in the admin panel get their own
       filter button, labelled with the name he typed. */
    rows.forEach(function (row) {
      var cat = row.getAttribute("data-category");
      if (!cat || labels[cat]) return;
      var label = row.getAttribute("data-category-label") || cat;
      labels[cat] = label;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      btn.setAttribute("data-filter", cat);
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = label;
      bar.appendChild(btn);
    });
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll(".filter-btn")
    );
    if (!buttons.length) return;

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
          ? "Showing all " + rows.length + " tools"
          : "Showing " + shown + " of " + rows.length + " tools — " +
            (labels[filter] || filter);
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
     Ratings: one 1-5 star vote per tool and per PDF per
     device (localStorage), stored as one counter per star
     value. A tool and its PDF have SEPARATE rating pools:
     the tool keeps the original <slug> pool (historical
     votes stay with the tool) and the PDF uses <slug>-pdf.
     Each card shows its own average + rating count beside
     its stars; every vote also feeds the footer total.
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
        /* Abacus can take 20s+ to answer when overloaded
           (measured 2026-12-09: reads timing out past 15-20s
           on desktop and phone alike). The old 8s timeout
           declared "Could not save rating" while the server
           was still working, so hits now wait up to 30s. */
        var timer = setTimeout(function () {
          cleanup();
          var err = new Error("counter timeout");
          err.isTimeout = true;
          reject(err);
        }, action === "hit" ? 30000 : 15000);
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

    function counterNow(action, key) {
      if (action === "hit" || !("fetch" in window)) {
        return counterJsonp(action, key);
      }
      var ctrl = ("AbortController" in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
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
        .catch(function (e) {
          if (timer) clearTimeout(timer);
          /* A timed-out read means the server is overloaded;
             firing a second JSONP request only adds load and
             steals rate-limit budget from rating hits. */
          if (e && e.name === "AbortError") throw e;
          return counterJsonp(action, key);
        });
    }

    /* Abacus rate-limits to about 30 requests per 10 seconds
       per IP (mobile carrier IPs are shared), and a rating
       change plus average reads used to burst past it, which
       showed "Could not save rating" on a real phone. Space
       request starts 350ms apart and retry failed hits. */
    var nextCounterSlot = 0;
    var counterQueue = [];
    var counterPumping = false;
    function counter(action, key) {
      return new Promise(function (resolve, reject) {
        counterQueue.push({
          action: action, key: key, resolve: resolve, reject: reject
        });
        pumpCounterQueue();
      });
    }
    function pumpCounterQueue() {
      if (counterPumping) return;
      counterPumping = true;
      (function step() {
        if (!counterQueue.length) { counterPumping = false; return; }
        /* Rating/view hits jump ahead of queued reads so a
           tap never waits behind footer average reads. */
        var idx = 0;
        for (var i = 0; i < counterQueue.length; i++) {
          if (counterQueue[i].action === "hit") { idx = i; break; }
        }
        var item = counterQueue.splice(idx, 1)[0];
        var now = Date.now();
        var wait = Math.max(0, nextCounterSlot - now);
        /* A rating tap must not wait seconds behind slots
           reserved by queued footer reads. */
        if (item.action === "hit") wait = Math.min(wait, 700);
        nextCounterSlot = Math.max(now, nextCounterSlot) + 350;
        setTimeout(function () {
          counterNow(item.action, item.key).then(item.resolve, item.reject);
          step();
        }, wait);
      })();
    }

    function hitWithRetry(key, attemptsLeft) {
      return counter("hit", key).catch(function (err) {
        /* Never retry a timeout: the slow request may still
           land server-side, and a blind retry would count
           the same vote twice. Fast failures (rate limit,
           network) are safe to retry after a pause. */
        if (attemptsLeft <= 1 || (err && err.isTimeout)) throw err;
        return new Promise(function (resolve) {
          setTimeout(resolve, 4000);
        }).then(function () { return hitWithRetry(key, attemptsLeft - 1); });
      });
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

    /* Average rating from the five star-value counters.
       Changing a rating hits a matching "x<stars>" cancel
       counter for the old value, so the net count per star
       value is plus minus cancel. */
    function fetchAverage(slug) {
      var keys = [];
      [1, 2, 3, 4, 5].forEach(function (stars) {
        keys.push("rating-" + slug + "-" + stars);
        keys.push("rating-" + slug + "-x" + stars);
      });
      return Promise.all(keys.map(function (key) {
        return counter("get", key);
      })).then(function (counts) {
        var total = 0, sum = 0;
        [1, 2, 3, 4, 5].forEach(function (stars, i) {
          var net = Math.max(0, counts[i * 2] - counts[i * 2 + 1]);
          total += net;
          sum += net * stars;
        });
        return { count: total, sum: sum, average: total ? sum / total : 0 };
      });
    }

    var footerRating = { count: null, sum: 0 };
    function renderFooterRating() {
      var avgEl = document.getElementById("ratingAverage");
      var countEl = document.getElementById("ratingCount");
      if (!avgEl || !countEl || footerRating.count === null) return;
      avgEl.textContent = footerRating.count
        ? (footerRating.sum / footerRating.count).toFixed(1) + " / 5" : "—";
      countEl.textContent = fmt(footerRating.count);
      /* Never cache a zero: a slow/rate-limited counter read
         resolves missing buckets as 0, and caching that zero
         hid the real total for six hours. */
      if (footerRating.count > 0) {
        storageSet("localStorage", "di-footer-rating", JSON.stringify({
          count: footerRating.count, sum: footerRating.sum, ts: Date.now()
        }));
      }
    }
    function paintFooterRating() {
      /* Reuse a cached footer rating for hours instead of
         ten counter reads on every page load — those reads
         competed with rating hits for the shared per-IP
         rate limit (carrier/hospital NAT) and helped votes
         fail. Fresh reads wait until the footer is seen. */
      try {
        var cached = JSON.parse(storageGet("localStorage", "di-footer-rating"));
        if (cached && cached.count > 0 && Date.now() - cached.ts < 6 * 60 * 60 * 1000) {
          footerRating = { count: cached.count, sum: cached.sum };
          renderFooterRating();
          return;
        }
      } catch (e) { /* no usable cache */ }
      var loaded = false;
      function load() {
        if (loaded) return;
        loaded = true;
        fetchAverage("global").then(function (r) {
          footerRating = { count: r.count, sum: r.sum };
          renderFooterRating();
          if (!r.count) { loaded = false; setTimeout(load, 15000); }
        }).catch(function () {
          loaded = false;
          setTimeout(load, 15000);
        });
      }
      var avgEl = document.getElementById("ratingAverage");
      if (avgEl && "IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          if (entries.some(function (en) { return en.isIntersecting; })) {
            io.disconnect();
            load();
          }
        }, { rootMargin: "200px" });
        io.observe(avgEl);
        setTimeout(load, 20000);
      } else {
        setTimeout(load, 4000);
      }
    }
    paintFooterRating();

    /* After this device rates, update the footer locally
       instead of re-reading twenty counters. */
    function updateFooterLocal(oldValue, newValue) {
      if (footerRating.count === null) return;
      if (!oldValue) footerRating.count += 1;
      footerRating.sum += newValue - (oldValue || 0);
      renderFooterRating();
    }

    /* Star widgets beside every tool and every PDF. */
    var widgetsBySlug = {};
    var currentPopupSlug = null;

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

    /* Per-card average + count, shown beside the stars.
       Loaded lazily when a card nears the viewport and
       cached per pool for 6h (like the footer), so opening
       the page never bursts ~680 counter reads for all
       35 tool + 35 PDF pools against the per-IP rate limit.
       In-flight loads are deduped per slug (card + popup). */
    var poolStats = {};
    function poolState(slug) {
      if (!poolStats[slug]) {
        poolStats[slug] = { count: null, sum: 0, loading: null };
        try {
          var cached = JSON.parse(
            storageGet("localStorage", "di-rating-stats-" + slug));
          if (cached && cached.count > 0 && Date.now() - cached.ts < 6 * 60 * 60 * 1000) {
            poolStats[slug].count = cached.count;
            poolStats[slug].sum = cached.sum;
            poolStats[slug].fresh = true;
          }
        } catch (e) { /* no usable cache */ }
      }
      return poolStats[slug];
    }
    function renderPoolCount(slug) {
      var st = poolState(slug);
      var text;
      if (st.count === null) text = "\u2605 \u2014";
      else if (!st.count) text = "No ratings yet";
      else text = "\u2605 " + (st.sum / st.count).toFixed(1) +
        " \u00b7 " + fmt(st.count) +
        (st.count === 1 ? " rating" : " ratings");
      (widgetsBySlug[slug] || []).forEach(function (w) {
        if (w.countEl) w.countEl.textContent = text;
      });
    }
    function savePoolCache(slug) {
      var st = poolState(slug);
      if (st.count === null) return;
      storageSet("localStorage", "di-rating-stats-" + slug,
        JSON.stringify({ count: st.count, sum: st.sum, ts: Date.now() }));
    }
    function loadPool(slug) {
      var st = poolState(slug);
      renderPoolCount(slug);
      if (st.fresh || st.loading || !isLive) return st.loading;
      st.loading = fetchAverage(slug).then(function (r) {
        st.count = r.count; st.sum = r.sum; st.fresh = true;
        st.loading = null;
        savePoolCache(slug);
        renderPoolCount(slug);
      }).catch(function () {
        st.loading = null; /* keep placeholder, stars still work */
      });
      return st.loading;
    }
    var poolObserver = ("IntersectionObserver" in window)
      ? new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              poolObserver.unobserve(en.target);
              loadPool(en.target.getAttribute("data-rating-slug"));
            }
          });
        }, { rootMargin: "300px" })
      : null;

    /* One tap saves the rating; tapping a different star
       afterwards changes it (old value is cancelled, new
       value added), so all five stars always keep working.
       One rating per tool per device still holds: changing
       moves the vote, it never adds a second one. */
    function rate(slug, value) {
      var old = storedRating(slug);
      var wasLoaded = poolState(slug).count !== null;
      if (old === value) {
        setSlugLabel(slug, "Your rating " + value +
          "★ is already saved — tap another star to change");
        return;
      }
      if (!isLive) {
        setSlugLabel(slug, "Rating works on the live website");
        return;
      }
      (widgetsBySlug[slug] || []).forEach(function (w) {
        w.buttons.forEach(function (b) { b.disabled = true; });
        paintWidget(w, value);
      });
      setSlugLabel(slug, "Saving your rating…");
      /* Only this tool's own counter decides success. The
         old code required 2-4 slow hits to ALL succeed, so
         one overloaded request rejected the whole vote even
         when the rating itself had saved. Global/cancel
         counters now update best-effort in the background. */
      hitWithRetry("rating-" + slug + "-" + value, 3).then(function () {
        storageSet("localStorage", "di-rating-" + slug, String(value));
        (widgetsBySlug[slug] || []).forEach(function (w) {
          w.buttons.forEach(function (b) { b.disabled = false; });
        });
        setSlugLabel(slug, "Thanks! You rated " + value +
          "★ — tap another star to change");
        if (wasLoaded) {
          var st = poolState(slug);
          if (!old) st.count += 1;
          st.sum += value - (old || 0);
          savePoolCache(slug);
          renderPoolCount(slug);
        }
        updateFooterLocal(old, value);
        if (currentPopupSlug === slug) {
          currentPopupSlug = null;
          setTimeout(closePopup, 1400);
        }
        var secondary = ["rating-global-" + value];
        if (old) {
          secondary.push("rating-" + slug + "-x" + old);
          secondary.push("rating-global-x" + old);
        }
        secondary.forEach(function (key) {
          hitWithRetry(key, 3).catch(function () { /* best effort */ });
        });
      }).catch(function () {
        (widgetsBySlug[slug] || []).forEach(function (w) {
          w.buttons.forEach(function (b) { b.disabled = false; });
          paintWidget(w, old);
        });
        setSlugLabel(slug, "Could not save rating — please tap a star again");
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

      var countEl = document.createElement("span");
      countEl.className = "star-count";

      var label = document.createElement("span");
      label.className = "star-label";

      var widget = { wrap: wrap, label: label, countEl: countEl,
        buttons: [] };
      var mine = storedRating(slug);

      [1, 2, 3, 4, 5].forEach(function (value) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "star-btn";
        btn.textContent = "★";
        btn.setAttribute("aria-label",
          "Rate " + title + " " + value + (value === 1 ? " star" : " stars"));
        btn.addEventListener("mouseenter", function () {
          paintWidget(widget, value);
        });
        btn.addEventListener("mouseleave", function () {
          paintWidget(widget, storedRating(slug));
        });
        btn.addEventListener("click", function () { rate(slug, value); });
        stars.appendChild(btn);
        widget.buttons.push(btn);
      });

      label.textContent = mine
        ? "Your rating: " + mine + "★"
        : (kind === "tool" ? "Rate this tool" : "Rate this PDF");
      paintWidget(widget, mine);

      wrap.appendChild(stars);
      wrap.appendChild(countEl);
      wrap.appendChild(label);
      (widgetsBySlug[slug] = widgetsBySlug[slug] || []).push(widget);
      renderPoolCount(slug);
      if (kind === "popup") loadPool(slug);
      else if (poolObserver) poolObserver.observe(wrap);
      else setTimeout(function () { loadPool(slug); }, 2000);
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

    [["#projects .project-row", "tool"], ["#pdf-guides .project-row", "pdf"], ["#resources .project-row", "pdf"]]
      .forEach(function (pair) {
        Array.prototype.slice.call(document.querySelectorAll(pair[0]))
          .forEach(function (row) {
            var info = rowSlugAndTitle(row);
            var main = row.querySelector(".project-main");
            if (!info || !main) return;
            /* Separate pools: tool = <slug> (historical votes),
               PDF = <slug>-pdf (fresh pool). */
            var poolSlug = pair[1] === "pdf" ? info.slug + "-pdf" : info.slug;
            main.appendChild(createWidget(poolSlug, info.title, pair[1]));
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
      currentPopupSlug = null;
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
      currentPopupSlug = slug;
      popup.querySelector(".rating-popup-title").textContent = title;
      var holder = popup.querySelector(".rating-popup-stars");
      holder.innerHTML = "";
      holder.appendChild(createWidget(slug, title, "popup"));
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
      /* Download proceeds untouched; popup follows shortly.
         The popup rates the PDF pool, not the tool pool. */
      setTimeout(function () {
        showPopup(info.slug + "-pdf", info.title);
      }, 700);
    });
  })();
})();
