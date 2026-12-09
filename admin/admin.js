/* DARK IBRAHIM Admin Panel — no-code editor for his own website.
   Login: his own GitHub fine-grained token, kept only in this
   browser's localStorage and sent only to api.github.com.
   Pure logic below is exported for node tests. */
(function (global) {
  "use strict";

  var OWNER = "darkibrahim193-tech";
  var REPO = "darkibrahim193-tech.github.io";
  var BRANCH = "main";
  var API = "https://api.github.com";
  var TOKEN_KEY = "di-admin-token";
  var CATEGORIES = {
    web: "Web and API",
    recon: "Recon and OSINT",
    network: "Network",
    utilities: "Utilities"
  };
  var ICONS = {
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    recon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    network: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/></svg>',
    utilities: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7z"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>'
  };

  /* ---------- pure logic (tested) ---------- */

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function validateAccount(user) {
    if (!user || typeof user.login !== "string") {
      return { ok: false, error: "Token দিয়ে account যাচাই করা যায়নি।" };
    }
    if (user.login !== OWNER) {
      return { ok: false, error: "এই token " + user.login +
        " account-এর। শুধু " + OWNER + " account-এর token চলবে।" };
    }
    return { ok: true };
  }

  function validateRepoUrl(url) {
    var m = String(url || "").trim().match(
      /^https:\/\/github\.com\/darkibrahim193-tech\/([A-Za-z0-9._-]+)\/?$/);
    if (!m) {
      return { ok: false, error: "GitHub link হতে হবে: " +
        "https://github.com/darkibrahim193-tech/REPO-NAME" };
    }
    return { ok: true, repo: m[1],
      url: "https://github.com/" + OWNER + "/" + m[1] };
  }

  /* Accept pdfs/name.pdf or the full site URL; return pdfs/name.pdf
     (star-rating slug is derived from this path by script.js). */
  function normalizePdfPath(input) {
    var s = String(input || "").trim();
    if (!s) return { ok: true, path: "" };
    s = s.replace(/^https:\/\/darkibrahim193-tech\.github\.io\//, "");
    s = s.replace(/^\//, "");
    if (!/^pdfs\/[A-Za-z0-9._-]+\.pdf$/.test(s)) {
      return { ok: false, error: "PDF link হতে হবে pdfs/name.pdf " +
        "অথবা https://darkibrahim193-tech.github.io/pdfs/name.pdf" };
    }
    return { ok: true, path: s };
  }

  function normalizeVersion(v) {
    var s = String(v || "").trim();
    if (!s) return "";
    return /^v/i.test(s) ? "v" + s.slice(1) : "v" + s;
  }

  function parseToolCount(html) {
    var m = String(html).match(
      /<dt>Open-Source Tools<\/dt><dd>(\d+)<\/dd>/);
    return m ? parseInt(m[1], 10) : null;
  }

  /* Every place the tool count is written. Each pattern must
     match; missing pattern = error, never a silent half-edit. */
  function countPatterns(n) {
    return [
      "Creator of " + n + " open-source security tools",
      n + " open-source security tools",
      "All " + n + " tools on this site",
      "<dt>Open-Source Tools</dt><dd>" + n + "</dd>",
      "all " + n + " tools are now live",
      "All " + n + " free security tools",
      'All <span class="count">' + n + "</span>",
      "Showing all " + n + " tools"
    ];
  }

  function incrementCounts(html, from, to) {
    var out = String(html), changed = [];
    countPatterns(from).forEach(function (pat, i) {
      var replacement = countPatterns(to)[i];
      var hits = out.split(pat).length - 1;
      if (!hits) throw new Error("Count pattern not found: " + pat);
      out = out.split(pat).join(replacement);
      changed.push({ pattern: pat, hits: hits });
    });
    return { html: out, changed: changed };
  }

  function incrementScriptCounts(js, from, to) {
    var pat = '"' + from + ' tools — all on GitHub"';
    var hits = String(js).split(pat).length - 1;
    if (!hits) throw new Error("Script count pattern not found");
    return { js: String(js).split(pat)
      .join('"' + to + ' tools — all on GitHub"'), hits: hits };
  }

  function buildToolCard(tool) {
    var badge = tool.isNew ? ' <span class="new-badge">New</span>' : "";
    var tags = (tool.tags || []).filter(Boolean).map(function (t) {
      return '<span class="tag">' + escapeHtml(t) + "</span>";
    }).join("");
    var pdf = tool.pdfPath
      ? '\n              <a class="project-link" href="' +
        escapeHtml(tool.pdfPath) + '" download>Download PDF ↓</a>'
      : "";
    return [
      '          <article class="project-row" data-category="' +
        escapeHtml(tool.category) + '">',
      '            <span class="project-icon" aria-hidden="true">' +
        (ICONS[tool.category] || ICONS.utilities) + "</span>",
      '            <div class="project-main">',
      "              <h3>" + escapeHtml(tool.name) +
        ' <span class="version">' + escapeHtml(tool.version) + "</span>" +
        badge + "</h3>",
      "              <p>" + escapeHtml(tool.description) + "</p>",
      '              <div class="tags">' + tags + "</div>",
      "            </div>",
      '            <div class="project-side">',
      '              <span class="lang"><span class="dot" ' +
        'style="background:#3572A5"></span>' +
        escapeHtml(tool.language || "Python") + "</span>",
      '              <a class="project-link" href="' +
        escapeHtml(tool.repoUrl) +
        '" target="_blank" rel="noopener">GitHub →</a>' + pdf,
      "            </div>",
      "          </article>"
    ].join("\n");
  }

  function buildPdfCard(tool) {
    var badge = tool.isNew ? ' <span class="new-badge">New</span>' : "";
    return [
      '          <article class="project-row">',
      '            <span class="project-icon" aria-hidden="true">' +
        ICONS.pdf + "</span>",
      '            <div class="project-main">',
      "              <h3>" + escapeHtml(tool.name) +
        ' <span class="version">' + escapeHtml(tool.version) + "</span>" +
        badge + "</h3>",
      "              <p>" + escapeHtml(tool.pdfDescription ||
        tool.description) + "</p>",
      '              <div class="tags"><span class="tag">PDF Guide</span>' +
        '<span class="tag">Bengali + English</span></div>',
      "            </div>",
      '            <div class="project-side">',
      '              <span class="lang"><span class="dot" ' +
        'style="background:#E8A33D"></span>PDF</span>',
      '              <a class="project-link" href="' +
        escapeHtml(tool.pdfPath) + '" download>Download PDF ↓</a>',
      "            </div>",
      "          </article>"
    ].join("\n");
  }

  var PROJECTS_END = "\n        </div>\n\n        <div class=\"wip-strip\">";
  var PDF_END = "\n        </div>\n      </div>\n    </section>" +
    "\n\n    <!-- ============ CERTIFICATION ============ -->";

  function insertTool(html, tool) {
    html = String(html);
    if (html.indexOf('href="' + tool.repoUrl + '"') >= 0) {
      throw new Error("এই GitHub link-এর tool আগেই ওয়েবসাইটে আছে।");
    }
    var from = parseToolCount(html);
    if (!from) throw new Error("Tool count খুঁজে পাওয়া যায়নি।");
    var to = from + 1;
    var summary = ["Tool count: " + from + " → " + to];
    if (tool.isNew) {
      var badges = html.split(' <span class="new-badge">New</span>')
        .length - 1;
      html = html.split(' <span class="new-badge">New</span>').join("");
      summary.push("আগের New badge সরানো হবে (" + badges + "টি)");
    }
    if (html.indexOf(PROJECTS_END) < 0) {
      throw new Error("Project list-এর শেষ খুঁজে পাওয়া যায়নি।");
    }
    html = html.replace(PROJECTS_END,
      "\n" + buildToolCard(tool) + "\n" + PROJECTS_END);
    summary.push("নতুন tool card যোগ হবে: " + tool.name + " " +
      tool.version);
    if (tool.pdfPath) {
      if (html.indexOf(PDF_END) < 0) {
        throw new Error("PDF list-এর শেষ খুঁজে পাওয়া যায়নি।");
      }
      html = html.replace(PDF_END,
        "\n" + buildPdfCard(tool) + "\n" + PDF_END);
      summary.push("PDF guide card যোগ হবে: " + tool.pdfPath);
    }
    var counted = incrementCounts(html, from, to);
    summary.push("Count আপডেট হবে " +
      counted.changed.reduce(function (a, c) { return a + c.hits; }, 0) +
      " জায়গায়");
    return { html: counted.html, from: from, to: to, summary: summary };
  }

  function validateNotice(n) {
    if (!n || typeof n !== "object") return "Notice data ঠিক নেই।";
    if (n.enabled && !String(n.text || "").trim()) {
      return "Notice চালু থাকলে লেখা দিতেই হবে।";
    }
    if (n.linkUrl && !/^https:\/\//.test(n.linkUrl)) {
      return "Notice link অবশ্যই https:// দিয়ে শুরু হতে হবে।";
    }
    if (n.linkLabel && n.text.indexOf(n.linkLabel) < 0) {
      return "Link-এর লেখাটা notice-এর লেখার ভেতরে থাকতে হবে।";
    }
    return "";
  }

  var logic = {
    OWNER: OWNER, REPO: REPO, CATEGORIES: CATEGORIES,
    escapeHtml: escapeHtml, validateAccount: validateAccount,
    validateRepoUrl: validateRepoUrl,
    normalizePdfPath: normalizePdfPath,
    normalizeVersion: normalizeVersion,
    parseToolCount: parseToolCount,
    incrementCounts: incrementCounts,
    incrementScriptCounts: incrementScriptCounts,
    buildToolCard: buildToolCard, buildPdfCard: buildPdfCard,
    insertTool: insertTool, validateNotice: validateNotice
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = logic;
  }
  global.AdminLogic = logic;
  if (typeof document === "undefined") return;

  /* ---------- browser UI ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var token = "";
  try { token = localStorage.getItem(TOKEN_KEY) || ""; } catch (e) {}
  var siteData = null;
  var pending = null; /* {title, summary, previewHtml, run} */

  function show(id, on) { $(id).style.display = on ? "" : "none"; }
  function msg(id, text, ok) {
    var el = $(id);
    el.textContent = text || "";
    el.className = "msg" + (text ? (ok ? " ok" : " err") : "");
  }
  function busy(btn, on, label) {
    btn.disabled = on;
    if (label) btn.textContent = label;
  }

  function api(path, options) {
    options = options || {};
    var headers = {
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (token) headers.Authorization = "Bearer " + token;
    return fetch(API + path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; })
        .then(function (data) {
          if (!r.ok) {
            var err = new Error(data.message || ("HTTP " + r.status));
            err.status = r.status;
            throw err;
          }
          return data;
        });
    });
  }

  function friendlyError(e) {
    if (e && (e.status === 401 || e.status === 403)) {
      return "Token কাজ করছে না — মেয়াদ শেষ বা permission কম। " +
        "নতুন token বানিয়ে আবার login করো।";
    }
    if (e && e.status === 404) {
      return "GitHub-এ খুঁজে পাওয়া যায়নি। Token-এ এই repo-র " +
        "access দেওয়া আছে কিনা দেখো।";
    }
    if (e && e.status === 409) {
      return "ওয়েবসাইট অন্য জায়গা থেকে বদলে গেছে। আবার চেষ্টা করো।";
    }
    return "সমস্যা হয়েছে: " + ((e && e.message) || e);
  }

  function b64decodeUtf8(b64) {
    var bin = atob(String(b64).replace(/\n/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }
  function b64encodeUtf8(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function getFile(path) {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path +
      "?ref=" + BRANCH).then(function (d) {
      return { text: b64decodeUtf8(d.content), sha: d.sha };
    });
  }

  /* One atomic commit for 1+ files via the Git Data API.
     transform(filesByPath) -> {path: newText}; on a moved head
     it reloads and re-applies once, never force-overwrites. */
  function commitFiles(paths, transform, message, retried) {
    var files = {};
    return Promise.all(paths.map(function (p) {
      return getFile(p).then(function (f) { files[p] = f.text; });
    })).then(function () {
      var updates = transform(files);
      return api("/repos/" + OWNER + "/" + REPO + "/git/ref/heads/" +
        BRANCH).then(function (ref) {
        var headSha = ref.object.sha;
        return api("/repos/" + OWNER + "/" + REPO + "/git/commits/" +
          headSha).then(function (head) {
          return Promise.all(Object.keys(updates).map(function (p) {
            return api("/repos/" + OWNER + "/" + REPO + "/git/blobs", {
              method: "POST",
              body: { content: b64encodeUtf8(updates[p]),
                encoding: "base64" }
            }).then(function (blob) {
              return { path: p, mode: "100644", type: "blob",
                sha: blob.sha };
            });
          })).then(function (tree) {
            return api("/repos/" + OWNER + "/" + REPO + "/git/trees", {
              method: "POST",
              body: { base_tree: head.tree.sha, tree: tree }
            });
          }).then(function (tree) {
            return api("/repos/" + OWNER + "/" + REPO + "/git/commits", {
              method: "POST",
              body: { message: message, tree: tree.sha,
                parents: [headSha] }
            });
          }).then(function (commit) {
            return api("/repos/" + OWNER + "/" + REPO +
              "/git/refs/heads/" + BRANCH, {
                method: "PATCH",
                body: { sha: commit.sha, force: false }
              }).then(function () { return commit; });
          });
        });
      });
    }).catch(function (e) {
      if (!retried && e && (e.status === 409 || e.status === 422)) {
        return commitFiles(paths, transform, message, true);
      }
      throw e;
    });
  }

  function askConfirm(title, summary, previewHtml, run) {
    pending = { run: run };
    $("confirmTitle").textContent = title;
    $("confirmSummary").innerHTML = summary.map(function (s) {
      return "<li>" + escapeHtml(s) + "</li>";
    }).join("");
    $("confirmPreview").innerHTML = previewHtml || "";
    show("confirmBox", true);
    $("confirmBox").scrollIntoView({ behavior: "smooth" });
  }

  function done(commit) {
    show("confirmBox", false);
    msg("globalMsg", "সেভ হয়েছে ✅ Live হতে ১–২ মিনিট লাগতে পারে। " +
      "Commit: " + commit.html_url, true);
    loadDashboard();
  }

  /* ----- login ----- */
  function verifyToken(candidate) {
    token = candidate;
    return api("/user").then(function (user) {
      var check = validateAccount(user);
      if (!check.ok) throw new Error(check.error);
      return api("/repos/" + OWNER + "/" + REPO);
    }).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) {
        throw new Error("Token-এ এই repo-তে লেখার permission নেই। " +
          "Contents: Read and write দিয়ে token বানাও।");
      }
    });
  }

  function enterPanel() {
    show("loginBox", false);
    show("panelBox", true);
    loadDashboard();
    loadSiteData();
  }

  $("loginBtn").addEventListener("click", function () {
    var candidate = $("tokenInput").value.trim();
    if (!candidate) { msg("loginMsg", "আগে token বসাও।"); return; }
    busy(this, true, "যাচাই হচ্ছে…");
    verifyToken(candidate).then(function () {
      try { localStorage.setItem(TOKEN_KEY, candidate); } catch (e) {}
      $("tokenInput").value = "";
      msg("loginMsg", "");
      enterPanel();
    }).catch(function (e) {
      token = "";
      msg("loginMsg", friendlyError(e));
    }).then(function () {
      busy($("loginBtn"), false, "Login করো");
    });
  });

  $("logoutBtn").addEventListener("click", function () {
    token = "";
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    show("panelBox", false);
    show("loginBox", true);
    msg("globalMsg", "");
  });

  /* ----- dashboard ----- */
  function loadDashboard() {
    Promise.all([
      getFile("index.html"),
      api("/repos/" + OWNER + "/" + REPO + "/commits?sha=" + BRANCH +
        "&per_page=1")
    ]).then(function (r) {
      var count = parseToolCount(r[0].text);
      $("statTools").textContent = count == null ? "?" : count;
      var c = r[1][0];
      $("statCommit").textContent = c
        ? c.commit.message.split("\n")[0] + " (" +
          c.sha.slice(0, 7) + ")"
        : "—";
    }).catch(function (e) { msg("globalMsg", friendlyError(e)); });
  }

  function loadSiteData() {
    getFile("data/site.json").then(function (f) {
      siteData = JSON.parse(f.text);
      var n = siteData.notice || {};
      $("noticeEnabled").checked = n.enabled !== false;
      $("noticeTag").value = n.tag || "";
      $("noticeStrong").value = n.strong || "";
      $("noticeText").value = n.text || "";
      $("noticeLinkLabel").value = n.linkLabel || "";
      $("noticeLinkUrl").value = n.linkUrl || "";
      var h = siteData.hero || {};
      $("heroAvailability").value = h.availability || "";
      $("heroRole").value = h.role || "";
      $("heroMotto").value = h.motto || "";
      $("heroMottoSmall").value = h.mottoSmall || "";
      $("heroLead").value = h.lead || "";
    }).catch(function (e) { msg("globalMsg", friendlyError(e)); });
  }

  function saveSiteData(mutator, message, title, summary) {
    askConfirm(title, summary, "", function () {
      return commitFiles(["data/site.json"], function (files) {
        var data = JSON.parse(files["data/site.json"]);
        mutator(data);
        siteData = data;
        return { "data/site.json": JSON.stringify(data, null, 2) + "\n" };
      }, message);
    });
  }

  $("noticeSaveBtn").addEventListener("click", function () {
    var notice = {
      enabled: $("noticeEnabled").checked,
      tag: $("noticeTag").value.trim(),
      strong: $("noticeStrong").value.trim(),
      text: $("noticeText").value,
      linkLabel: $("noticeLinkLabel").value.trim(),
      linkUrl: $("noticeLinkUrl").value.trim()
    };
    var err = validateNotice(notice);
    if (err) { msg("globalMsg", err); return; }
    saveSiteData(function (data) { data.notice = notice; },
      "Admin panel: update notice", "Notice সেভ করবে?",
      ["Notice " + (notice.enabled ? "চালু" : "বন্ধ") + " থাকবে",
       "Tag: " + (notice.tag || "(খালি)"),
       "লেখা: " + notice.strong + notice.text]);
  });

  $("heroSaveBtn").addEventListener("click", function () {
    var hero = {
      availability: $("heroAvailability").value.trim(),
      role: $("heroRole").value.trim(),
      motto: $("heroMotto").value.trim(),
      mottoSmall: $("heroMottoSmall").value.trim(),
      lead: $("heroLead").value.trim()
    };
    if (!hero.role || !hero.lead) {
      msg("globalMsg", "Role আর পরিচিতি লেখা খালি রাখা যাবে না।");
      return;
    }
    saveSiteData(function (data) { data.hero = hero; },
      "Admin panel: update hero text", "Hero লেখা সেভ করবে?",
      ["Role: " + hero.role, "পরিচিতি: " + hero.lead]);
  });

  /* ----- add tool ----- */
  $("toolPreviewBtn").addEventListener("click", function () {
    var repo = validateRepoUrl($("toolRepo").value);
    if (!repo.ok) { msg("globalMsg", repo.error); return; }
    var pdf = normalizePdfPath($("toolPdf").value);
    if (!pdf.ok) { msg("globalMsg", pdf.error); return; }
    var tool = {
      name: $("toolName").value.trim(),
      version: normalizeVersion($("toolVersion").value),
      category: $("toolCategory").value,
      description: $("toolDesc").value.trim(),
      repoUrl: repo.url,
      pdfPath: pdf.path,
      pdfDescription: $("toolPdfDesc").value.trim(),
      language: $("toolLang").value.trim() || "Python",
      tags: $("toolTags").value.split(",").map(function (t) {
        return t.trim();
      }).filter(Boolean),
      isNew: $("toolNew").checked
    };
    if (!tool.name || !tool.version || !tool.description) {
      msg("globalMsg", "Tool-এর নাম, version আর বর্ণনা দিতেই হবে।");
      return;
    }
    if (!CATEGORIES[tool.category]) {
      msg("globalMsg", "Category ঠিক নেই।");
      return;
    }
    busy(this, true, "Preview বানাচ্ছি…");
    var self = this;
    Promise.all([getFile("index.html"), getFile("script.js")])
      .then(function (r) {
        var result = insertTool(r[0].text, tool);
        incrementScriptCounts(r[1].text, result.from, result.to);
        askConfirm("নতুন tool যোগ করবে?", result.summary,
          '<div class="preview-card">' + buildToolCard(tool) + "</div>",
          function () {
            return commitFiles(["index.html", "script.js"],
              function (files) {
                var res = insertTool(files["index.html"], tool);
                var scr = incrementScriptCounts(files["script.js"],
                  res.from, res.to);
                return { "index.html": res.html, "script.js": scr.js };
              }, "Admin panel: add tool " + tool.name + " " +
                tool.version);
          });
        msg("globalMsg", "");
      }).catch(function (e) {
        msg("globalMsg", e && e.status ? friendlyError(e) : e.message);
      }).then(function () {
        busy(self, false, "Preview দেখো");
      });
  });

  $("confirmYesBtn").addEventListener("click", function () {
    if (!pending) return;
    busy(this, true, "সেভ হচ্ছে…");
    var self = this;
    pending.run().then(function (commit) {
      pending = null;
      done(commit);
    }).catch(function (e) {
      msg("globalMsg", friendlyError(e));
    }).then(function () {
      busy(self, false, "হ্যাঁ, সেভ করো");
    });
  });
  $("confirmNoBtn").addEventListener("click", function () {
    pending = null;
    show("confirmBox", false);
  });

  /* ----- start ----- */
  if (token) {
    verifyToken(token).then(enterPanel).catch(function () {
      token = "";
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      msg("loginMsg", "আগের token আর কাজ করছে না। নতুন token দিয়ে " +
        "login করো।");
    });
  }
})(typeof window !== "undefined" ? window : globalThis);
