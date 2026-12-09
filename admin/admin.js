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
      /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)\/?$/);
    if (!m) {
      return { ok: false, error: "GitHub link হতে হবে: " +
        "https://github.com/OWNER/REPO-NAME (যেকোনো owner চলবে)" };
    }
    return { ok: true, owner: m[1], repo: m[2],
      url: "https://github.com/" + m[1] + "/" + m[2] };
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
    tool = withDeveloper(tool);
    var badge = (tool.flagship
        ? ' <span class="flagship-badge">Flagship</span>' : "") +
      (tool.isNew ? ' <span class="new-badge">New</span>' : "");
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
        (tool.iconHtml || ICONS[tool.category] || ICONS.utilities) + "</span>",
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


  /* ---------- full-access pure logic ---------- */

  function decodeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
      .replace(/&amp;/g, "&");
  }
  function stripTags(s) {
    return decodeHtml(String(s || "").replace(/<[^>]*>/g, ""))
      .replace(/\s+/g, " ").trim();
  }
  function slugify(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item";
  }
  function validateHttpsUrl(url, allowMailto) {
    var s = String(url || "").trim();
    if (allowMailto && /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
      return { ok: true, url: s };
    }
    if (!/^https:\/\/[^\s"'<>]+$/.test(s)) {
      return { ok: false, error: "Link অবশ্যই https:// দিয়ে শুরু হতে হবে।" };
    }
    return { ok: true, url: s };
  }
  function validateImageFile(name, size, type) {
    if (!/\.(jpe?g|png|webp)$/i.test(String(name || ""))) {
      return "ছবি হতে হবে JPG, PNG বা WebP।";
    }
    if (type && !/^image\/(jpeg|png|webp)$/.test(type)) {
      return "ছবির ধরন ঠিক নেই (JPG/PNG/WebP)।";
    }
    if (!size || size > 2 * 1024 * 1024) {
      return "ছবি সর্বোচ্চ 2MB হতে পারবে।";
    }
    return "";
  }
  function validatePdfFile(name, size) {
    if (!/\.pdf$/i.test(String(name || ""))) return "শুধু PDF ফাইল চলবে।";
    if (!size || size > 20 * 1024 * 1024) {
      return "PDF সর্বোচ্চ 20MB হতে পারবে।";
    }
    return "";
  }
  function safeFileName(name) {
    var parts = String(name || "").split(".");
    var ext = parts.length > 1 ? parts.pop().toLowerCase() : "";
    var base = slugify(parts.join("."));
    return ext ? base + "." + ext.replace(/[^a-z0-9]/g, "") : base;
  }

  /* --- tools --- */
  function projectSegment(html) {
    var start = html.indexOf('<div class="project-list" id="projectList">');
    var end = html.indexOf('<div class="wip-strip">', start);
    if (start < 0 || end < 0) throw new Error("Tool list পাওয়া যায়নি।");
    return { start: start, end: end, text: html.slice(start, end) };
  }
  function splitArticles(segment) {
    var out = [], re = /<article class="project-row"[^>]*>[\s\S]*?<\/article>/g, m;
    while ((m = re.exec(segment))) {
      out.push({ raw: m[0], start: m.index, end: m.index + m[0].length });
    }
    return out;
  }
  function parseToolCard(raw) {
    var cat = (raw.match(/data-category="([^"]+)"/) || [])[1] || "utilities";
    var h3 = (raw.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1] || "";
    var version = stripTags((h3.match(
      /<span class="version">([\s\S]*?)<\/span>/) || [])[1] || "");
    var name = stripTags(h3.replace(/<span class="version">[\s\S]*?<\/span>/, "")
      .replace(/<span class="(?:new|flagship)-badge">[\s\S]*?<\/span>/g, ""));
    var desc = stripTags((raw.match(
      /<div class="project-main">[\s\S]*?<p>([\s\S]*?)<\/p>/) || [])[1] || "");
    var dev = (desc.match(/Developer:\s*([^.]+)\./) || [])[1] || "";
    var tags = [], tm, tre = /<span class="tag">([\s\S]*?)<\/span>/g;
    while ((tm = tre.exec(raw))) {
      var tag = stripTags(tm[1]);
      if (tag.indexOf("Developer:") !== 0) tags.push(tag);
    }
    var lang = stripTags((raw.match(
      /<span class="lang">[\s\S]*?<\/span>([\s\S]*?)<\/span>/) || [])[1] || "");
    var repoUrl = (raw.match(
      /href="(https:\/\/github\.com\/[^"]+)"[^>]*>GitHub/) || [])[1] || "";
    var pdfPath = (raw.match(/href="(pdfs\/[^"]+\.pdf)"/) || [])[1] || "";
    var icon = (raw.match(
      /<span class="project-icon"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || "";
    return { name: name, version: version, category: cat,
      description: desc, developer: dev.trim(), tags: tags,
      language: lang || "Python", repoUrl: repoUrl, pdfPath: pdfPath,
      isNew: raw.indexOf('class="new-badge"') >= 0,
      flagship: raw.indexOf('class="flagship-badge"') >= 0,
      iconHtml: icon, raw: raw };
  }
  function parseTools(html) {
    var seg = projectSegment(String(html));
    return splitArticles(seg.text).map(function (a) {
      var t = parseToolCard(a.raw);
      t.start = seg.start + a.start; t.end = seg.start + a.end;
      return t;
    });
  }
  function pdfSegment(html) {
    var start = html.indexOf('<section id="pdf-guides"');
    var end = html.indexOf('<section id="certification"', start);
    if (start < 0 || end < 0) throw new Error("PDF list পাওয়া যায়নি।");
    return { start: start, end: end, text: html.slice(start, end) };
  }
  function parsePdfCards(html) {
    var seg = pdfSegment(String(html));
    return splitArticles(seg.text).map(function (a) {
      var t = parseToolCard(a.raw);
      t.start = seg.start + a.start; t.end = seg.start + a.end;
      t.pdfDescription = t.description;
      return t;
    });
  }
  function withDeveloper(tool) {
    var t = Object.assign({}, tool);
    var dev = String(t.developer || "").trim();
    if (dev) {
      var line = "Developer: " + dev + ".";
      if (t.description.indexOf(line) < 0) {
        t.description = t.description.replace(/\s+$/, "") + " " + line;
      }
      t.tags = (t.tags || []).filter(function (x) {
        return x.indexOf("Developer:") !== 0;
      }).concat(["Developer: " + dev]);
    }
    return t;
  }
  function removeBadge(html) {
    return html.split(' <span class="new-badge">New</span>').join("");
  }
  function updateTool(html, oldRepoUrl, tool) {
    html = String(html);
    var tools = parseTools(html);
    var cur = tools.filter(function (t) {
      return t.repoUrl === oldRepoUrl;
    })[0];
    if (!cur) throw new Error("Tool খুঁজে পাওয়া যায়নি।");
    if (tool.repoUrl !== oldRepoUrl && tools.some(function (t) {
      return t.repoUrl === tool.repoUrl;
    })) throw new Error("এই GitHub link-এর tool আগেই আছে।");
    var merged = withDeveloper(Object.assign({}, tool, {
      iconHtml: cur.iconHtml, flagship: cur.flagship }));
    if (merged.isNew) html = removeBadge(html);
    tools = parseTools(html);
    cur = tools.filter(function (t) { return t.repoUrl === oldRepoUrl; })[0];
    html = html.slice(0, cur.start) + buildToolCard(merged) +
      html.slice(cur.end);
    /* PDF card: update / add / remove to match */
    var pdfs = parsePdfCards(html);
    var pdfCard = pdfs.filter(function (p) {
      return (cur.pdfPath && p.pdfPath === cur.pdfPath) ||
        p.name === cur.name;
    })[0];
    if (merged.pdfPath && pdfCard) {
      html = html.slice(0, pdfCard.start) + buildPdfCard(merged) +
        html.slice(pdfCard.end);
    } else if (merged.pdfPath && !pdfCard) {
      if (html.indexOf(PDF_END) < 0) throw new Error("PDF list-এর শেষ পাওয়া যায়নি।");
      html = html.replace(PDF_END, "\n" + buildPdfCard(merged) + "\n" + PDF_END);
    } else if (!merged.pdfPath && pdfCard) {
      html = html.slice(0, pdfCard.start) + html.slice(pdfCard.end);
    }
    return { html: html, summary: ["Tool আপডেট হবে: " + merged.name +
      " " + merged.version] };
  }
  function deleteTool(html, repoUrl) {
    html = String(html);
    var tools = parseTools(html);
    var cur = tools.filter(function (t) { return t.repoUrl === repoUrl; })[0];
    if (!cur) throw new Error("Tool খুঁজে পাওয়া যায়নি।");
    var from = parseToolCount(html);
    if (!from || from < 2) throw new Error("Tool count ঠিক নেই।");
    html = html.slice(0, cur.start) + html.slice(cur.end);
    var pdfs = parsePdfCards(html);
    var pdfCard = pdfs.filter(function (p) {
      return (cur.pdfPath && p.pdfPath === cur.pdfPath) || p.name === cur.name;
    })[0];
    if (pdfCard) html = html.slice(0, pdfCard.start) + html.slice(pdfCard.end);
    var counted = incrementCounts(html, from, from - 1);
    return { html: counted.html, from: from, to: from - 1, tool: cur,
      summary: ["Tool মুছে যাবে: " + cur.name,
        "Tool count: " + from + " → " + (from - 1),
        pdfCard ? "PDF card-ও মুছে যাবে" : "PDF card ছিল না"] };
  }
  function reorderTool(html, repoUrl, dir) {
    html = String(html);
    var tools = parseTools(html);
    var i = tools.findIndex(function (t) { return t.repoUrl === repoUrl; });
    var j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= tools.length) {
      throw new Error("আর সরানো যাবে না।");
    }
    var a = tools[Math.min(i, j)], b = tools[Math.max(i, j)];
    html = html.slice(0, a.start) + b.raw + html.slice(a.end, b.start) +
      a.raw + html.slice(b.end);
    return { html: html, summary: [tools[i].name + " " +
      (dir < 0 ? "উপরে" : "নিচে") + " সরবে"] };
  }
  function updateNoticeCount(siteData, from, to) {
    var data = JSON.parse(JSON.stringify(siteData || {}));
    if (data.notice && typeof data.notice.text === "string") {
      data.notice.text = data.notice.text.split(
        "all " + from + " tools").join("all " + to + " tools");
    }
    return data;
  }

  /* --- members --- */
  function memberSegment(html) {
    var start = html.indexOf('<section id="members"');
    var endMark = '\n    <!-- ============ ABOUT';
    var end = html.indexOf(endMark, start);
    if (start < 0 || end < 0) throw new Error("Member list পাওয়া যায়নি।");
    return { start: start, end: end, text: html.slice(start, end) };
  }
  function parseMembers(html) {
    html = String(html);
    var seg = memberSegment(html);
    var starts = [], re = /<article class="panel mentor-card">/g, m;
    while ((m = re.exec(seg.text))) starts.push(m.index);
    return starts.map(function (st, idx) {
      var en = idx + 1 < starts.length ? starts[idx + 1]
        : seg.text.lastIndexOf("\n      </div>");
      var raw = seg.text.slice(st, en);
      var name = stripTags((raw.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1] || "");
      var role = stripTags((raw.match(
        /<p class="mentor-role">([\s\S]*?)<\/p>/) || [])[1] || "");
      var photo = (raw.match(/<img class="mentor-photo" src="([^"]+)"/) ||
        [])[1] || "";
      var links = [], lm,
        lre = /<a class="btn[^"]*" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
      while ((lm = lre.exec(raw))) {
        links.push({ url: decodeHtml(lm[1]),
          label: stripTags(lm[2]).replace(/\s*↗$/, "") });
      }
      var skills = [], sm, sre = /<span class="skill">([\s\S]*?)<\/span>/g;
      while ((sm = sre.exec(raw))) skills.push(stripTags(sm[1]));
      var skillsId = (raw.match(/data-target="([^"]+)"/) || [])[1] ||
        ("skills-" + slugify(name));
      var skillsStart = raw.indexOf('<div class="skill-groups');
      return { name: name, role: role, photo: photo, links: links,
        skills: skills, skillsId: skillsId, raw: raw,
        rawSkills: skillsStart >= 0 ? raw.slice(skillsStart) : "",
        start: seg.start + st, end: seg.start + en };
    });
  }
  function buildMember(member) {
    var id = member.skillsId || ("skills-" + slugify(member.name));
    var links = (member.links || []).filter(function (l) {
      return l.url && l.label;
    }).map(function (l) {
      return '              <a class="btn btn-amber btn-small" href="' +
        escapeHtml(l.url) + '" target="_blank" rel="noopener">' +
        escapeHtml(l.label) + " ↗</a>";
    }).join("\n");
    var skillsHtml;
    if (member.rawSkills && member.keepRawSkills) {
      skillsHtml = member.rawSkills.replace(/\s+$/, "");
    } else {
      var chips = (member.skills || []).filter(Boolean).map(function (s) {
        return '              <span class="skill">' + escapeHtml(s) +
          "</span>";
      }).join("\n");
      skillsHtml = [
        '        <div class="skill-groups mentor-skills" id="' +
          escapeHtml(id) + '">',
        '          <article class="panel skill-group">',
        "            <h3>Skills</h3>",
        '            <div class="skills-cloud">',
        chips,
        "            </div>",
        "          </article>",
        "        </div>"
      ].join("\n");
    }
    return [
      '        <article class="panel mentor-card">',
      '          <img class="mentor-photo" src="' +
        escapeHtml(member.photo || "logo.jpg") + '" alt="' +
        escapeHtml(member.name) + '" width="180" height="180">',
      '          <div class="mentor-info">',
      "            <h3>" + escapeHtml(member.name) + "</h3>",
      member.role ? '            <p class="mentor-role">' +
        escapeHtml(member.role) + "</p>" : null,
      '            <p class="mentor-links">',
      links || null,
      '              <button class="btn btn-amber btn-small skills-toggle" type="button" data-target="' +
        escapeHtml(id) + '" aria-expanded="false" aria-controls="' +
        escapeHtml(id) + '">Skills</button>',
      "            </p>",
      "          </div>",
      "        </article>",
      skillsHtml,
      ""
    ].filter(function (x) { return x !== null; }).join("\n");
  }
  function addMember(html, member) {
    html = String(html);
    if (parseMembers(html).some(function (m) {
      return m.name.toLowerCase() === member.name.toLowerCase();
    })) throw new Error("এই নামের member আগেই আছে।");
    var seg = memberSegment(html);
    var insertAt = seg.start + seg.text.lastIndexOf("\n      </div>");
    html = html.slice(0, insertAt) + "\n" + buildMember(member) +
      html.slice(insertAt);
    return { html: html, summary: ["নতুন member যোগ হবে: " + member.name] };
  }
  function updateMember(html, oldName, member) {
    html = String(html);
    var cur = parseMembers(html).filter(function (m) {
      return m.name === oldName;
    })[0];
    if (!cur) throw new Error("Member খুঁজে পাওয়া যায়নি।");
    var sameSkills = JSON.stringify(cur.skills) ===
      JSON.stringify(member.skills || []);
    var merged = Object.assign({}, member, {
      skillsId: cur.skillsId, rawSkills: cur.rawSkills,
      keepRawSkills: sameSkills });
    html = html.slice(0, cur.start) + buildMember(merged) +
      html.slice(cur.end);
    return { html: html, summary: ["Member আপডেট হবে: " + member.name] };
  }
  function deleteMember(html, name) {
    html = String(html);
    var cur = parseMembers(html).filter(function (m) {
      return m.name === name;
    })[0];
    if (!cur) throw new Error("Member খুঁজে পাওয়া যায়নি।");
    html = html.slice(0, cur.start) + html.slice(cur.end);
    return { html: html, member: cur,
      summary: ["Member মুছে যাবে: " + name] };
  }
  function reorderMember(html, name, dir) {
    html = String(html);
    var members = parseMembers(html);
    var i = members.findIndex(function (m) { return m.name === name; });
    var j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= members.length) {
      throw new Error("আর সরানো যাবে না।");
    }
    var a = members[Math.min(i, j)], b = members[Math.max(i, j)];
    html = html.slice(0, a.start) + b.raw + html.slice(a.end, b.start) +
      a.raw + html.slice(b.end);
    return { html: html, summary: [name + " " +
      (dir < 0 ? "উপরে" : "নিচে") + " সরবে"] };
  }

  /* --- FAQ --- */
  function faqSegment(html) {
    var start = html.indexOf('<div class="faq-list">');
    var end = html.indexOf("</div>\n      </div>\n    </section>", start);
    if (start < 0 || end < 0) throw new Error("FAQ list পাওয়া যায়নি।");
    return { start: start, end: end, text: html.slice(start, end) };
  }
  function parseFaqs(html) {
    var seg = faqSegment(String(html)), out = [], m,
      re = /<details class="panel faq-item"[^>]*>[\s\S]*?<\/details>/g;
    while ((m = re.exec(seg.text))) {
      out.push({
        question: stripTags((m[0].match(
          /<summary>([\s\S]*?)<\/summary>/) || [])[1] || ""),
        answer: stripTags((m[0].match(
          /<div class="faq-body">([\s\S]*?)<\/div>/) || [])[1] || ""),
        raw: m[0], start: seg.start + m.index,
        end: seg.start + m.index + m[0].length });
    }
    return out;
  }
  function buildFaq(faq, open) {
    return [
      '          <details class="panel faq-item"' + (open ? " open" : "") + ">",
      "            <summary>" + escapeHtml(faq.question) + "</summary>",
      '            <div class="faq-body">',
      "              <p>" + escapeHtml(faq.answer) + "</p>",
      "            </div>",
      "          </details>"
    ].join("\n");
  }
  function addFaq(html, faq) {
    html = String(html);
    var seg = faqSegment(html);
    html = html.slice(0, seg.end) + buildFaq(faq, false) + "\n        " +
      html.slice(seg.end);
    return { html: html, summary: ["নতুন FAQ যোগ হবে: " + faq.question] };
  }
  function updateFaq(html, index, faq) {
    html = String(html);
    var faqs = parseFaqs(html);
    if (!faqs[index]) throw new Error("FAQ পাওয়া যায়নি।");
    var keepRaw = faqs[index].question === faq.question &&
      faqs[index].answer === faq.answer;
    html = html.slice(0, faqs[index].start) +
      (keepRaw ? faqs[index].raw : buildFaq(faq, index === 0)) +
      html.slice(faqs[index].end);
    return { html: html, summary: ["FAQ আপডেট হবে: " + faq.question] };
  }
  function deleteFaq(html, index) {
    html = String(html);
    var faqs = parseFaqs(html);
    if (!faqs[index]) throw new Error("FAQ পাওয়া যায়নি।");
    html = html.slice(0, faqs[index].start) + html.slice(faqs[index].end);
    return { html: html, faq: faqs[index],
      summary: ["FAQ মুছে যাবে: " + faqs[index].question] };
  }
  function reorderFaq(html, index, dir) {
    html = String(html);
    var faqs = parseFaqs(html), j = index + (dir < 0 ? -1 : 1);
    if (!faqs[index] || j < 0 || j >= faqs.length) {
      throw new Error("আর সরানো যাবে না।");
    }
    var a = faqs[Math.min(index, j)], b = faqs[Math.max(index, j)];
    html = html.slice(0, a.start) + b.raw + html.slice(a.end, b.start) +
      a.raw + html.slice(b.end);
    return { html: html, summary: ["FAQ সরবে: " + faqs[index].question] };
  }

  /* --- About paragraphs --- */
  function parseAbout(html) {
    var m = String(html).match(
      /<article class="panel about-card">([\s\S]*?)<\/article>/);
    if (!m) throw new Error("About লেখা পাওয়া যায়নি।");
    var paras = [], pm, re = /<p>([\s\S]*?)<\/p>/g;
    while ((pm = re.exec(m[1]))) paras.push(stripTags(pm[1]));
    return paras;
  }
  function updateAbout(html, paras) {
    html = String(html);
    var clean = paras.map(function (p) { return String(p).trim(); })
      .filter(Boolean);
    if (!clean.length) throw new Error("About লেখা খালি রাখা যাবে না।");
    var inner = "\n" + clean.map(function (p) {
      return "            <p>" + escapeHtml(p) + "</p>";
    }).join("\n") + "\n          ";
    var out = html.replace(
      /(<article class="panel about-card">)[\s\S]*?(<\/article>)/,
      "$1" + inner + "$2");
    if (out === html) throw new Error("About লেখা বদলানো যায়নি।");
    return { html: out, summary: ["About লেখা আপডেট হবে (" +
      clean.length + " paragraph)"] };
  }

  /* --- connect cards / links --- */
  function connectSegment(html) {
    var start = html.indexOf('<div class="connect-grid">');
    var end = html.indexOf("</div>\n      </div>\n    </section>", start);
    if (start < 0 || end < 0) throw new Error("Connect list পাওয়া যায়নি।");
    return { start: start, end: end, text: html.slice(start, end) };
  }
  function parseConnectCards(html) {
    var seg = connectSegment(String(html)), out = [], m,
      re = /<a class="panel connect-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    while ((m = re.exec(seg.text))) {
      out.push({ url: decodeHtml(m[1]),
        label: stripTags((m[2].match(/<b>([\s\S]*?)<\/b>/) || [])[1] || ""),
        sub: stripTags((m[2].match(/<b>[\s\S]*?<\/b><span>([\s\S]*?)<\/span>/) ||
          [])[1] || ""),
        raw: m[0], start: seg.start + m.index,
        end: seg.start + m.index + m[0].length });
    }
    return out;
  }
  function buildConnectCard(card) {
    return [
      '          <a class="panel connect-card" href="' +
        escapeHtml(card.url) + '" target="_blank" rel="noopener">',
      '            <span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></span>',
      "            <span><b>" + escapeHtml(card.label) + "</b><span>" +
        escapeHtml(card.sub || "") + "</span></span>",
      '            <span class="arrow" aria-hidden="true">↗</span>',
      "          </a>"
    ].join("\n");
  }
  function addConnectCard(html, card) {
    html = String(html);
    var seg = connectSegment(html);
    html = html.slice(0, seg.end) + buildConnectCard(card) + "\n        " +
      html.slice(seg.end);
    return { html: html, summary: ["নতুন link card যোগ হবে: " + card.label] };
  }
  function updateConnectCard(html, index, card) {
    html = String(html);
    var cards = parseConnectCards(html);
    if (!cards[index]) throw new Error("Link card পাওয়া যায়নি।");
    html = html.slice(0, cards[index].start) + buildConnectCard(card) +
      html.slice(cards[index].end);
    return { html: html, summary: ["Link card আপডেট হবে: " + card.label] };
  }
  function deleteConnectCard(html, index) {
    html = String(html);
    var cards = parseConnectCards(html);
    if (!cards[index]) throw new Error("Link card পাওয়া যায়নি।");
    html = html.slice(0, cards[index].start) + html.slice(cards[index].end);
    return { html: html, card: cards[index],
      summary: ["Link card মুছে যাবে: " + cards[index].label] };
  }
  function replaceMainTelegram(html, url) {
    var check = validateHttpsUrl(url);
    if (!check.ok) throw new Error(check.error);
    var hits = String(html).split("https://t.me/Hunter_1B4H14").length - 1;
    if (!hits) throw new Error("আগের Telegram link পাওয়া যায়নি।");
    return { html: String(html).split("https://t.me/Hunter_1B4H14")
      .join(check.url), hits: hits,
      summary: ["তোমার Telegram link বদলাবে (" + hits + " জায়গায়)"] };
  }

  function validateAccent(color) {
    return /^#[0-9a-fA-F]{6}$/.test(String(color || ""))
      ? "" : "রঙ ঠিক নেই।";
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
    insertTool: insertTool, validateNotice: validateNotice,
    decodeHtml: decodeHtml, stripTags: stripTags, slugify: slugify,
    validateHttpsUrl: validateHttpsUrl,
    validateImageFile: validateImageFile,
    validatePdfFile: validatePdfFile, safeFileName: safeFileName,
    parseTools: parseTools, parsePdfCards: parsePdfCards,
    withDeveloper: withDeveloper, updateTool: updateTool,
    deleteTool: deleteTool, reorderTool: reorderTool,
    updateNoticeCount: updateNoticeCount,
    parseMembers: parseMembers, buildMember: buildMember,
    addMember: addMember, updateMember: updateMember,
    deleteMember: deleteMember, reorderMember: reorderMember,
    parseFaqs: parseFaqs, buildFaq: buildFaq, addFaq: addFaq,
    updateFaq: updateFaq, deleteFaq: deleteFaq, reorderFaq: reorderFaq,
    parseAbout: parseAbout, updateAbout: updateAbout,
    parseConnectCards: parseConnectCards,
    buildConnectCard: buildConnectCard, addConnectCard: addConnectCard,
    updateConnectCard: updateConnectCard,
    deleteConnectCard: deleteConnectCard,
    replaceMainTelegram: replaceMainTelegram,
    validateAccent: validateAccent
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
            var value = updates[p];
            if (value && value.delete) {
              return { path: p, mode: "100644", type: "blob",
                sha: null };
            }
            var content = (value && value.base64) ? value.base64
              : b64encodeUtf8(value);
            return api("/repos/" + OWNER + "/" + REPO + "/git/blobs", {
              method: "POST",
              body: { content: content, encoding: "base64" }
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

  function askConfirm(title, summary, previewHtml, run, requireText) {
    pending = { run: run, requireText: requireText || "" };
    $("confirmTitle").textContent = title;
    $("confirmSummary").innerHTML = summary.map(function (s) {
      return "<li>" + escapeHtml(s) + "</li>";
    }).join("");
    $("confirmPreview").innerHTML = previewHtml || "";
    var oldGuard = $("confirmGuard");
    if (oldGuard) oldGuard.remove();
    if (requireText) {
      var guard = document.createElement("label");
      guard.id = "confirmGuard";
      guard.innerHTML = "নিশ্চিত করতে নামটা হুবহু লেখো: <b></b>" +
        '<input id="confirmGuardInput" type="text" autocomplete="off">';
      guard.querySelector("b").textContent = requireText;
      $("confirmPreview").appendChild(guard);
    }
    show("confirmBox", true);
    $("confirmBox").scrollIntoView({ behavior: "smooth" });
  }

  function done(commit) {
    show("confirmBox", false);
    msg("globalMsg", "সেভ হয়েছে ✅ Live হতে ১–২ মিনিট লাগতে পারে। " +
      "Commit: " + commit.html_url, true);
    loadDashboard();
    refreshAll().catch(function () {});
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
    refreshAll().catch(function (e) {
      msg("globalMsg", friendlyError(e));
    });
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
      try { $("statMembers").textContent = parseMembers(r[0].text).length; }
      catch (e) {}
      if (!indexCache) indexCache = r[0].text;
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
      renderTexts();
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
      developer: $("toolDeveloper").value.trim(),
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
            return commitFiles(
              ["index.html", "script.js", "data/site.json"],
              function (files) {
                var res = insertTool(files["index.html"], tool);
                var scr = incrementScriptCounts(files["script.js"],
                  res.from, res.to);
                var data = updateNoticeCount(
                  JSON.parse(files["data/site.json"]), res.from, res.to);
                return { "index.html": res.html, "script.js": scr.js,
                  "data/site.json": JSON.stringify(data, null, 2) + "\n" };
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
    if (pending.requireText) {
      var typed = ($("confirmGuardInput") || {}).value || "";
      if (typed.trim() !== pending.requireText) {
        msg("globalMsg", "নামটা হুবহু লিখলেই delete হবে।");
        return;
      }
    }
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


  /* ----- full-access UI ----- */
  var indexCache = "";
  var editingMember = null; /* old name or null */
  var editingFaq = -1;
  var editingConnect = -1;
  var memberPhotoData = null; /* {name, base64} */
  var TEXT_FIELDS = [
    ["membersHeading", "Members heading"], ["membersSub", "Members sub"],
    ["aboutHeading", "About heading"], ["aboutSub", "About sub"],
    ["servicesHeading", "Services heading"],
    ["servicesSub", "Services sub"],
    ["featuredHeading", "Featured heading"],
    ["featuredSub", "Featured sub"],
    ["projectsHeading", "Projects heading"],
    ["pdfHeading", "PDF heading"], ["pdfSub", "PDF sub"],
    ["faqHeading", "FAQ heading"], ["faqSub", "FAQ sub"],
    ["connectHeading", "Connect heading"],
    ["connectText", "Connect লেখা"],
    ["footerBrand", "Footer পরিচিতি"], ["footerMotto", "Footer motto"]
  ];
  var COLOR_PRESETS = [
    ["Amber (default)", "#e8a33d"], ["Cyber Blue", "#38bdf8"],
    ["Neon Green", "#3ddc84"], ["Blood Red", "#ff5c5c"],
    ["Purple", "#a78bfa"], ["Pink", "#f472b6"]
  ];

  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = html;
    return d.firstElementChild;
  }
  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () {
        resolve(String(r.result).split(",")[1] || "");
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  function refreshAll() {
    return getFile("index.html").then(function (f) {
      indexCache = f.text;
      renderTools(); renderMembers(); renderFaqs(); renderConnect();
      renderAbout(); loadDashboard(); loadPdfs(); loadHistory();
    });
  }
  function saveIndex(transform, message, title, summary, preview,
      requireText, extraFiles) {
    askConfirm(title, summary, preview || "", function () {
      var paths = ["index.html", "script.js", "data/site.json"];
      return commitFiles(paths, function (files) {
        var res = transform(files["index.html"]);
        var out = { "index.html": res.html };
        if (res.from && res.to && res.from !== res.to) {
          out["script.js"] = incrementScriptCounts(
            files["script.js"], res.from, res.to).js;
          var data = updateNoticeCount(
            JSON.parse(files["data/site.json"]), res.from, res.to);
          out["data/site.json"] = JSON.stringify(data, null, 2) + "\n";
        }
        if (extraFiles) {
          Object.keys(extraFiles).forEach(function (k) {
            out[k] = extraFiles[k];
          });
        }
        return out;
      }, message).then(function (commit) {
        refreshAll();
        return commit;
      });
    }, requireText);
  }

  /* tabs */
  document.querySelectorAll("#tabs .tab").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#tabs .tab").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      document.querySelectorAll("[data-panel]").forEach(function (sec) {
        sec.style.display =
          sec.getAttribute("data-panel") === btn.getAttribute("data-tab")
            ? "" : "none";
      });
    });
  });

  /* ----- tools manager ----- */
  function toolFormHtml(tool, prefix) {
    var cats = Object.keys(CATEGORIES).map(function (c) {
      return '<option value="' + c + '"' +
        (tool.category === c ? " selected" : "") + ">" +
        CATEGORIES[c] + "</option>";
    }).join("");
    return '<div class="item"><h4>✏️ ' + escapeHtml(tool.name) + "</h4>" +
      '<label>নাম<input id="' + prefix + 'Name" value="' +
        escapeHtml(tool.name) + '"></label>' +
      '<label>Version<input id="' + prefix + 'Version" value="' +
        escapeHtml(tool.version) + '"></label>' +
      '<label>Developer credit<input id="' + prefix +
        'Developer" value="' + escapeHtml(tool.developer || "") +
        '" placeholder="অন্যের tool হলে নাম"></label>' +
      '<label>Category<select id="' + prefix + 'Category">' + cats +
        "</select></label>" +
      '<label>বর্ণনা<textarea id="' + prefix + 'Desc" rows="4">' +
        escapeHtml(tool.description) + "</textarea></label>" +
      '<label>GitHub link<input id="' + prefix + 'Repo" value="' +
        escapeHtml(tool.repoUrl) + '"></label>' +
      '<label>PDF link<input id="' + prefix + 'Pdf" value="' +
        escapeHtml(tool.pdfPath || "") + '" placeholder="pdfs/name.pdf"></label>' +
      '<label>Tags (কমা দিয়ে)<input id="' + prefix + 'Tags" value="' +
        escapeHtml((tool.tags || []).join(", ")) + '"></label>' +
      '<label>Language<input id="' + prefix + 'Lang" value="' +
        escapeHtml(tool.language || "Python") + '"></label>' +
      '<label class="check"><input type="checkbox" id="' + prefix +
        'New"' + (tool.isNew ? " checked" : "") + "> New badge</label>" +
      '<div class="row"><button class="btn primary small" id="' +
        prefix + 'Save">সেভ করো</button>' +
      '<button class="btn ghost small" id="' + prefix +
        'Cancel">বাতিল</button></div></div>';
  }
  function renderTools() {
    var q = ($("toolSearch").value || "").toLowerCase();
    var box = $("toolList");
    box.innerHTML = "";
    parseTools(indexCache).forEach(function (tool) {
      if (q && tool.name.toLowerCase().indexOf(q) < 0) return;
      var item = el('<div class="item"><h4>' + escapeHtml(tool.name) +
        ' <small>' + escapeHtml(tool.version) + "</small>" +
        (tool.isNew ? " 🆕" : "") + "</h4><p>" +
        escapeHtml(CATEGORIES[tool.category] || tool.category) +
        (tool.developer ? " · Developer: " +
          escapeHtml(tool.developer) : "") + "</p><p>" +
        escapeHtml(tool.repoUrl) + '</p><div class="row">' +
        '<button class="btn cyan small" data-act="edit">Edit</button>' +
        '<button class="btn ghost small" data-act="up">⬆ উপরে</button>' +
        '<button class="btn ghost small" data-act="down">⬇ নিচে</button>' +
        '<button class="btn danger small" data-act="del">Delete</button>' +
        "</div></div>");
      item.querySelector('[data-act="edit"]').onclick = function () {
        $("toolEditBox").innerHTML = toolFormHtml(tool, "te");
        $("toolEditBox").scrollIntoView({ behavior: "smooth" });
        $("teCancel").onclick = function () {
          $("toolEditBox").innerHTML = "";
        };
        $("teSave").onclick = function () {
          var repo = validateRepoUrl($("teRepo").value);
          if (!repo.ok) { msg("globalMsg", repo.error); return; }
          var pdf = normalizePdfPath($("tePdf").value);
          if (!pdf.ok) { msg("globalMsg", pdf.error); return; }
          var updated = {
            name: $("teName").value.trim(),
            version: normalizeVersion($("teVersion").value),
            developer: $("teDeveloper").value.trim(),
            category: $("teCategory").value,
            description: $("teDesc").value.trim(),
            repoUrl: repo.url, pdfPath: pdf.path,
            pdfDescription: $("teDesc").value.trim(),
            tags: $("teTags").value.split(",").map(function (t) {
              return t.trim();
            }).filter(Boolean),
            language: $("teLang").value.trim() || "Python",
            isNew: $("teNew").checked
          };
          if (!updated.name || !updated.version || !updated.description) {
            msg("globalMsg", "নাম, version, বর্ণনা লাগবেই।"); return;
          }
          saveIndex(function (html) {
            if (updated.isNew) html = removeBadge(html);
            return updateTool(html, tool.repoUrl, updated);
          }, "Admin panel: update tool " + updated.name,
            "Tool আপডেট করবে?",
            [updated.name + " " + updated.version,
             "GitHub: " + updated.repoUrl],
            '<div class="preview-card">' +
              buildToolCard(updated) + "</div>");
        };
      };
      item.querySelector('[data-act="del"]').onclick = function () {
        saveIndex(function (html) { return deleteTool(html, tool.repoUrl); },
          "Admin panel: delete tool " + tool.name,
          "⚠️ Tool delete করবে?",
          [tool.name + " ওয়েবসাইট থেকে মুছে যাবে",
           "Tool count এক কমে যাবে", "GitHub repo মুছবে না"],
          "", tool.name);
      };
      ["up", "down"].forEach(function (act) {
        item.querySelector('[data-act="' + act + '"]').onclick = function () {
          saveIndex(function (html) {
            return reorderTool(html, tool.repoUrl, act === "up" ? -1 : 1);
          }, "Admin panel: reorder tool " + tool.name,
            "Tool সরাবে?", [tool.name + (act === "up" ? " উপরে" : " নিচে") +
              " সরবে"]);
        };
      });
      box.appendChild(item);
    });
    if (!box.children.length) {
      box.innerHTML = '<p class="hint">কোনো tool পাওয়া যায়নি।</p>';
    }
  }
  $("toolSearch").addEventListener("input", renderTools);

  /* ----- members manager ----- */
  function memberLinksFromForm(existing) {
    var links = [];
    var tg = $("memberTelegram").value.trim();
    var gh = $("memberGithub").value.trim();
    var fb = $("memberFacebook").value.trim();
    var other = $("memberOtherLink").value.trim();
    if (tg) links.push({ url: tg, label: "@" +
      tg.replace(/\/$/, "").split("/").pop() });
    if (gh) links.push({ url: gh, label: "GitHub" });
    if (fb) links.push({ url: fb, label: "Facebook" });
    if (other) {
      var parts = other.split("|");
      if (parts.length === 2) {
        links.push({ label: parts[0].trim(), url: parts[1].trim() });
      }
    }
    if (!links.length && existing) return existing;
    return links;
  }
  function resetMemberForm() {
    editingMember = null; memberPhotoData = null;
    $("memberFormTitle").textContent = "➕ নতুন member যোগ করো";
    ["memberName", "memberRole", "memberSkills", "memberTelegram",
     "memberGithub", "memberFacebook", "memberOtherLink"].forEach(
      function (id) { $(id).value = ""; });
    $("memberPhotoFile").value = "";
    $("memberPhotoPreview").innerHTML = "";
    $("memberCancelBtn").style.display = "none";
  }
  function renderMembers() {
    var box = $("memberList");
    box.innerHTML = "";
    parseMembers(indexCache).forEach(function (member) {
      var item = el('<div class="item"><h4>👤 ' +
        escapeHtml(member.name) + "</h4><p>" +
        escapeHtml(member.role || "") + "</p><p>" +
        member.skills.length + " skills · " + member.links.length +
        ' links</p><div class="row">' +
        '<button class="btn cyan small" data-act="edit">Edit</button>' +
        '<button class="btn ghost small" data-act="up">⬆ উপরে</button>' +
        '<button class="btn ghost small" data-act="down">⬇ নিচে</button>' +
        '<button class="btn danger small" data-act="del">Delete</button>' +
        "</div></div>");
      item.querySelector('[data-act="edit"]').onclick = function () {
        editingMember = member.name;
        $("memberFormTitle").textContent = "✏️ Edit: " + member.name;
        $("memberName").value = member.name;
        $("memberRole").value = member.role || "";
        $("memberSkills").value = member.skills.join("\n");
        $("memberTelegram").value = (member.links.filter(function (l) {
          return l.url.indexOf("t.me/") >= 0;
        })[0] || {}).url || "";
        $("memberGithub").value = (member.links.filter(function (l) {
          return l.url.indexOf("github.com/") >= 0;
        })[0] || {}).url || "";
        $("memberFacebook").value = (member.links.filter(function (l) {
          return l.url.indexOf("facebook.com/") >= 0;
        })[0] || {}).url || "";
        $("memberPhotoPreview").innerHTML =
          '<img class="img-preview" src="../' +
          escapeHtml(member.photo) + '" alt="">' +
          '<p class="hint">নতুন ছবি না দিলে এই ছবিই থাকবে।</p>';
        $("memberCancelBtn").style.display = "";
        $("memberFormTitle").scrollIntoView({ behavior: "smooth" });
      };
      item.querySelector('[data-act="del"]').onclick = function () {
        saveIndex(function (html) {
          return deleteMember(html, member.name);
        }, "Admin panel: delete member " + member.name,
          "⚠️ Member delete করবে?",
          [member.name + " ওয়েবসাইট থেকে মুছে যাবে",
           "তার skills আর links-ও মুছে যাবে"],
          "", member.name);
      };
      ["up", "down"].forEach(function (act) {
        item.querySelector('[data-act="' + act + '"]').onclick = function () {
          saveIndex(function (html) {
            return reorderMember(html, member.name, act === "up" ? -1 : 1);
          }, "Admin panel: reorder member " + member.name,
            "Member সরাবে?", [member.name +
              (act === "up" ? " উপরে" : " নিচে") + " সরবে"]);
        };
      });
      box.appendChild(item);
    });
  }
  $("memberPhotoFile").addEventListener("change", function () {
    var file = this.files[0];
    memberPhotoData = null;
    if (!file) return;
    var err = validateImageFile(file.name, file.size, file.type);
    if (err) { msg("globalMsg", err); this.value = ""; return; }
    fileToBase64(file).then(function (b64) {
      memberPhotoData = { name: file.name, base64: b64 };
      $("memberPhotoPreview").innerHTML =
        '<img class="img-preview" src="data:' + file.type +
        ";base64," + b64 + '" alt="">';
    });
  });
  $("memberCancelBtn").addEventListener("click", resetMemberForm);
  $("memberSaveBtn").addEventListener("click", function () {
    var name = $("memberName").value.trim();
    if (!name) { msg("globalMsg", "Member-এর নাম দিতেই হবে।"); return; }
    var existing = editingMember ? parseMembers(indexCache).filter(
      function (m) { return m.name === editingMember; })[0] : null;
    var links = memberLinksFromForm(existing && existing.links);
    for (var i = 0; i < links.length; i++) {
      var check = validateHttpsUrl(links[i].url);
      if (!check.ok) { msg("globalMsg", check.error); return; }
    }
    var photoPath = existing ? existing.photo : "logo.jpg";
    var extra = null;
    if (memberPhotoData) {
      var ext = memberPhotoData.name.split(".").pop().toLowerCase();
      photoPath = slugify(name) + "." + (ext === "jpeg" ? "jpg" : ext);
      extra = {};
      extra[photoPath] = { base64: memberPhotoData.base64 };
    }
    var member = {
      name: name, role: $("memberRole").value.trim(), photo: photoPath,
      skills: $("memberSkills").value.split("\n").map(function (s) {
        return s.trim();
      }).filter(Boolean),
      links: links
    };
    var isEdit = !!editingMember, oldName = editingMember;
    saveIndex(function (html) {
      return isEdit ? updateMember(html, oldName, member)
        : addMember(html, member);
    }, "Admin panel: " + (isEdit ? "update" : "add") + " member " + name,
      isEdit ? "Member আপডেট করবে?" : "নতুন member যোগ করবে?",
      [name + (member.role ? " — " + member.role : ""),
       member.skills.length + " skills, " + links.length + " links",
       memberPhotoData ? "নতুন ছবি upload হবে: " + photoPath
         : "ছবি: " + photoPath],
      '<div class="preview-card"><h3>' + escapeHtml(name) +
        "</h3><p>" + escapeHtml(member.skills.join(", ")) + "</p></div>",
      null, extra);
    resetMemberForm();
  });

  /* ----- texts / about / faq ----- */
  function renderTexts() {
    var texts = (siteData && siteData.texts) || {};
    $("textsForm").innerHTML = TEXT_FIELDS.map(function (f) {
      var long = String(texts[f[0]] || "").length > 70;
      return "<label>" + f[1] + (long
        ? '<textarea id="txt-' + f[0] + '" rows="3">' +
          escapeHtml(texts[f[0]] || "") + "</textarea>"
        : '<input id="txt-' + f[0] + '" value="' +
          escapeHtml(texts[f[0]] || "") + '">') + "</label>";
    }).join("");
    var accent = (siteData && siteData.design &&
      siteData.design.accent) || "#e8a33d";
    $("accentColor").value = accent;
    document.querySelectorAll(".swatch").forEach(function (sw) {
      sw.classList.toggle("is-active",
        sw.getAttribute("data-color") === accent);
    });
  }
  $("textsSaveBtn").addEventListener("click", function () {
    var texts = {};
    TEXT_FIELDS.forEach(function (f) {
      texts[f[0]] = $("txt-" + f[0]).value.trim();
    });
    saveSiteData(function (data) { data.texts = texts; },
      "Admin panel: update section texts", "লেখা সেভ করবে?",
      ["Section heading, footer আর connect লেখা আপডেট হবে"]);
  });
  function renderAbout() {
    var paras = [];
    try { paras = parseAbout(indexCache); } catch (e) {}
    $("aboutForm").innerHTML = paras.map(function (p, i) {
      return '<label>Paragraph ' + (i + 1) +
        '<textarea id="about-' + i + '" rows="4">' + escapeHtml(p) +
        "</textarea></label>";
    }).join("") + '<label>নতুন paragraph (চাইলে)' +
      '<textarea id="about-new" rows="3"></textarea></label>';
  }
  $("aboutSaveBtn").addEventListener("click", function () {
    var paras = [];
    document.querySelectorAll('[id^="about-"]').forEach(function (ta) {
      if (ta.value.trim()) paras.push(ta.value.trim());
    });
    saveIndex(function (html) { return updateAbout(html, paras); },
      "Admin panel: update about text", "About সেভ করবে?",
      [paras.length + " paragraph থাকবে"]);
  });
  function renderFaqs() {
    var box = $("faqList");
    box.innerHTML = "";
    parseFaqs(indexCache).forEach(function (faq, i) {
      var item = el('<div class="item"><h4>❓ ' +
        escapeHtml(faq.question) + '</h4><div class="row">' +
        '<button class="btn cyan small" data-act="edit">Edit</button>' +
        '<button class="btn ghost small" data-act="up">⬆</button>' +
        '<button class="btn ghost small" data-act="down">⬇</button>' +
        '<button class="btn danger small" data-act="del">Delete</button>' +
        "</div></div>");
      item.querySelector('[data-act="edit"]').onclick = function () {
        editingFaq = i;
        $("faqFormTitle").textContent = "✏️ FAQ edit";
        $("faqQuestion").value = faq.question;
        $("faqAnswer").value = faq.answer;
        $("faqCancelBtn").style.display = "";
      };
      item.querySelector('[data-act="del"]').onclick = function () {
        saveIndex(function (html) { return deleteFaq(html, i); },
          "Admin panel: delete FAQ", "⚠️ FAQ delete করবে?",
          [faq.question], "", faq.question);
      };
      ["up", "down"].forEach(function (act) {
        item.querySelector('[data-act="' + act + '"]').onclick = function () {
          saveIndex(function (html) {
            return reorderFaq(html, i, act === "up" ? -1 : 1);
          }, "Admin panel: reorder FAQ", "FAQ সরাবে?", [faq.question]);
        };
      });
      box.appendChild(item);
    });
  }
  $("faqCancelBtn").addEventListener("click", function () {
    editingFaq = -1;
    $("faqFormTitle").textContent = "➕ নতুন FAQ";
    $("faqQuestion").value = ""; $("faqAnswer").value = "";
    $("faqCancelBtn").style.display = "none";
  });
  $("faqSaveBtn").addEventListener("click", function () {
    var faq = { question: $("faqQuestion").value.trim(),
      answer: $("faqAnswer").value.trim() };
    if (!faq.question || !faq.answer) {
      msg("globalMsg", "প্রশ্ন আর উত্তর দুটোই লাগবে।"); return;
    }
    var idx = editingFaq;
    saveIndex(function (html) {
      return idx >= 0 ? updateFaq(html, idx, faq) : addFaq(html, faq);
    }, "Admin panel: " + (idx >= 0 ? "update" : "add") + " FAQ",
      "FAQ সেভ করবে?", [faq.question]);
    $("faqCancelBtn").click();
  });

  /* ----- links ----- */
  function renderConnect() {
    var box = $("connectList");
    box.innerHTML = "";
    parseConnectCards(indexCache).forEach(function (card, i) {
      var item = el('<div class="item"><h4>🔗 ' +
        escapeHtml(card.label) + "</h4><p>" + escapeHtml(card.sub) +
        "</p><p>" + escapeHtml(card.url) + '</p><div class="row">' +
        '<button class="btn cyan small" data-act="edit">Edit</button>' +
        '<button class="btn danger small" data-act="del">Delete</button>' +
        "</div></div>");
      item.querySelector('[data-act="edit"]').onclick = function () {
        editingConnect = i;
        $("connectFormTitle").textContent = "✏️ Edit: " + card.label;
        $("connectLabel").value = card.label;
        $("connectSub").value = card.sub;
        $("connectUrl").value = card.url;
        $("connectCancelBtn").style.display = "";
      };
      item.querySelector('[data-act="del"]').onclick = function () {
        saveIndex(function (html) { return deleteConnectCard(html, i); },
          "Admin panel: delete link card " + card.label,
          "⚠️ Link card delete করবে?", [card.label + " — " + card.url],
          "", card.label);
      };
      box.appendChild(item);
    });
  }
  $("connectCancelBtn").addEventListener("click", function () {
    editingConnect = -1;
    $("connectFormTitle").textContent =
      "➕ নতুন link card (LinkedIn, Email ইত্যাদি)";
    ["connectLabel", "connectSub", "connectUrl"].forEach(function (id) {
      $(id).value = "";
    });
    $("connectCancelBtn").style.display = "none";
  });
  $("connectSaveBtn").addEventListener("click", function () {
    var card = { label: $("connectLabel").value.trim(),
      sub: $("connectSub").value.trim(),
      url: $("connectUrl").value.trim() };
    if (!card.label) { msg("globalMsg", "নাম দিতেই হবে।"); return; }
    var check = validateHttpsUrl(card.url, true);
    if (!check.ok) { msg("globalMsg", check.error); return; }
    card.url = check.url;
    var idx = editingConnect;
    saveIndex(function (html) {
      return idx >= 0 ? updateConnectCard(html, idx, card)
        : addConnectCard(html, card);
    }, "Admin panel: " + (idx >= 0 ? "update" : "add") +
      " link card " + card.label, "Link card সেভ করবে?",
      [card.label + " — " + card.url]);
    $("connectCancelBtn").click();
  });
  $("telegramSaveBtn").addEventListener("click", function () {
    var url = $("mainTelegram").value.trim();
    saveIndex(function (html) { return replaceMainTelegram(html, url); },
      "Admin panel: update Telegram link", "Telegram link বদলাবে?",
      ["নতুন link: " + url, "Mentor-এর Telegram বদলাবে না"]);
  });

  /* ----- logo / design ----- */
  $("logoFile").addEventListener("change", function () {
    var file = this.files[0];
    if (!file) return;
    var err = validateImageFile(file.name, file.size, file.type);
    if (err) { msg("globalMsg", err); this.value = ""; return; }
    fileToBase64(file).then(function (b64) {
      $("logoPreview").innerHTML = '<img class="img-preview" src="data:' +
        file.type + ";base64," + b64 + '" alt="">';
    });
  });
  $("logoSaveBtn").addEventListener("click", function () {
    var file = $("logoFile").files[0];
    if (!file) { msg("globalMsg", "আগে ছবি বেছে নাও।"); return; }
    var err = validateImageFile(file.name, file.size, file.type);
    if (err) { msg("globalMsg", err); return; }
    fileToBase64(file).then(function (b64) {
      askConfirm("Logo বদলাবে?", ["নতুন logo: " + file.name],
        '<img class="img-preview" src="data:' + file.type +
          ";base64," + b64 + '" alt="">',
        function () {
          return commitFiles([], function () {
            return { "logo.jpg": { base64: b64 } };
          }, "Admin panel: update logo");
        });
    });
  });
  COLOR_PRESETS.forEach(function (preset) {
    var sw = el('<button type="button" class="swatch" title="' +
      preset[0] + '" data-color="' + preset[1] +
      '" style="background:' + preset[1] + '"></button>');
    sw.onclick = function () {
      $("accentColor").value = preset[1];
      document.querySelectorAll(".swatch").forEach(function (x) {
        x.classList.toggle("is-active", x === sw);
      });
    };
    $("colorPresets").appendChild(sw);
  });
  $("designSaveBtn").addEventListener("click", function () {
    var color = $("accentColor").value;
    var err = validateAccent(color);
    if (err) { msg("globalMsg", err); return; }
    saveSiteData(function (data) {
      data.design = data.design || {};
      data.design.accent = color;
    }, "Admin panel: update accent color", "রঙ সেভ করবে?",
      ["নতুন accent রঙ: " + color]);
  });

  /* ----- PDFs ----- */
  function loadPdfs() {
    api("/repos/" + OWNER + "/" + REPO + "/contents/pdfs?ref=" + BRANCH)
      .then(function (files) {
        var pdfs = files.filter(function (f) {
          return /\.pdf$/i.test(f.name);
        });
        $("statPdfs").textContent = pdfs.length;
        var box = $("pdfList");
        box.innerHTML = "";
        pdfs.forEach(function (f) {
          var item = el('<div class="item"><h4>📄 ' +
            escapeHtml(f.name) + "</h4><p>" +
            Math.round(f.size / 1024) + ' KB</p><div class="row">' +
            '<button class="btn cyan small" data-act="copy">Link copy</button>' +
            '<button class="btn danger small" data-act="del">Delete</button>' +
            "</div></div>");
          item.querySelector('[data-act="copy"]').onclick = function () {
            var link = "pdfs/" + f.name;
            if (navigator.clipboard) navigator.clipboard.writeText(link);
            msg("globalMsg", "Copy হয়েছে: " + link, true);
          };
          item.querySelector('[data-act="del"]').onclick = function () {
            askConfirm("⚠️ PDF delete করবে?",
              [f.name + " মুছে যাবে"], "", function () {
                return commitFiles([], function () {
                  var out = {};
                  out["pdfs/" + f.name] = { delete: true };
                  return out;
                }, "Admin panel: delete PDF " + f.name)
                  .then(function (c) { loadPdfs(); return c; });
              }, f.name);
          };
          box.appendChild(item);
        });
      }).catch(function (e) { msg("globalMsg", friendlyError(e)); });
  }
  $("pdfFile").addEventListener("change", function () {
    if (this.files[0]) $("pdfName").value = safeFileName(this.files[0].name);
  });
  $("pdfUploadBtn").addEventListener("click", function () {
    var file = $("pdfFile").files[0];
    if (!file) { msg("globalMsg", "আগে PDF বেছে নাও।"); return; }
    var err = validatePdfFile(file.name, file.size);
    if (err) { msg("globalMsg", err); return; }
    var name = safeFileName($("pdfName").value || file.name);
    if (!/\.pdf$/.test(name)) {
      msg("globalMsg", "ফাইলের নাম .pdf দিয়ে শেষ হতে হবে।"); return;
    }
    fileToBase64(file).then(function (b64) {
      askConfirm("PDF upload করবে?",
        ["pdfs/" + name, "একই নাম থাকলে replace হবে"], "",
        function () {
          return commitFiles([], function () {
            var out = {};
            out["pdfs/" + name] = { base64: b64 };
            return out;
          }, "Admin panel: upload PDF " + name)
            .then(function (c) { loadPdfs(); return c; });
        });
    });
  });

  /* ----- history ----- */
  function loadHistory() {
    api("/repos/" + OWNER + "/" + REPO + "/commits?sha=" + BRANCH +
      "&per_page=10").then(function (commits) {
      $("historyList").innerHTML = commits.map(function (c) {
        return '<div class="history-item"><a target="_blank" ' +
          'rel="noopener" href="' + escapeHtml(c.html_url) + '">' +
          escapeHtml(c.commit.message.split("\n")[0]) + "</a><small>" +
          escapeHtml(c.sha.slice(0, 7)) + " · " +
          escapeHtml((c.commit.author.date || "").slice(0, 10)) +
          "</small></div>";
      }).join("");
    }).catch(function () {});
  }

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
