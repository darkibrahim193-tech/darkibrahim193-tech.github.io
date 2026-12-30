"use strict";
/* DARK IBRAHIM Admin Panel v2 — easy + professional.
   Parsers/builders match the CURRENT homepage markup (Dec-27 redesign):
   article.tool-row tools, article.pdf-card PDF guides, FAQ <details>.
   Logic is exported for node tests; UI runs only in a browser. */
(function (global) {
  var OWNER = "darkibrahim193-tech";
  var REPO = "darkibrahim193-tech.github.io";
  var BRANCH = "main";
  var CATEGORIES = {
    frameworks: "Security Frameworks", web: "Web Security Tools",
    network: "Network Security", recon: "Reconnaissance",
    auth: "Authentication & Token Security",
    defensive: "Defensive Security", ai: "AI Security",
    client: "Client Websites", utilities: "Utilities"
  };

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function decodeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ");
  }
  function stripTags(s) {
    return decodeHtml(String(s == null ? "" : s)
      .replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
  }
  function slugify(s) {
    return String(s || "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tool";
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function sectionRange(html, id) {
    var start = html.indexOf('<section id="' + id + '"');
    if (start < 0) throw new Error("Section পাওয়া যায়নি: " + id);
    var end = html.indexOf("<section ", start + 10);
    return { start: start, end: end < 0 ? html.length : end };
  }
  function articles(html, range, cls) {
    var seg = html.slice(range.start, range.end), out = [], m;
    var re = new RegExp('<article class="' + cls +
      '(?: [^"]*)?"[^>]*>[\\s\\S]*?</article>', "g");
    while ((m = re.exec(seg))) {
      out.push({ raw: m[0], start: range.start + m.index,
        end: range.start + m.index + m[0].length });
    }
    return out;
  }
  function attr(raw, name) {
    var m = raw.match(new RegExp(name + '="([^"]*)"'));
    return m ? decodeHtml(m[1]) : "";
  }

  /* ---------- tool count surfaces on the homepage ---------- */
  var COUNT_PHRASES = [
    " open-source security tools", " open-source tools",
    " public security tools", " public tools",
    " published security tools", " security tools",
    " tools are now live", " tools is in the searchable",
    " tools</strong>", " TOOLS</p>"
  ];
  function updateToolCounts(html, from, to) {
    if (from === to) return { html: html, hits: 0 };
    var hits = 0, out = String(html);
    COUNT_PHRASES.forEach(function (phrase) {
      var parts = out.split(from + phrase);
      if (parts.length > 1) {
        hits += parts.length - 1;
        out = parts.join(to + phrase);
      }
    });
    /* "all 35 tools" / "All 35 published tools" / hero link */
    [["all " + from + " tools", "all " + to + " tools"],
     ["All " + from + " published tools",
      "All " + to + " published tools"],
     ["<b>" + from + "</b><span>Open-source tools</span>",
      "<b>" + to + "</b><span>Open-source tools</span>"]
    ].forEach(function (pair) {
      var parts = out.split(pair[0]);
      if (parts.length > 1) {
        hits += parts.length - 1;
        out = parts.join(pair[1]);
      }
    });
    return { html: out, hits: hits };
  }
  function updatePdfCounts(html, from, to) {
    if (from === to) return { html: html, hits: 0 };
    var hits = 0, out = String(html);
    [["All " + from + " free PDF guides",
      "All " + to + " free PDF guides"],
     [from + " free PDF guides", to + " free PDF guides"]
    ].forEach(function (pair) {
      var parts = out.split(pair[0]);
      if (parts.length > 1) {
        hits += parts.length - 1;
        out = parts.join(pair[1]);
      }
    });
    return { html: out, hits: hits };
  }

  /* ---------- tools (article.tool-row) ---------- */
  function parseToolRow(a) {
    var raw = a.raw;
    var h3 = raw.match(/<h3>([\s\S]*?)<\/h3>/);
    var ver = h3 && h3[1].match(/<span class="ver">([^<]*)<\/span>/);
    var name = h3 ? stripTags(h3[1].replace(
      /<span class="ver">[\s\S]*?<\/span>/, "")) : "";
    var desc = raw.match(/<div class="tool-main">[\s\S]*?<p>([\s\S]*?)<\/p>/);
    var chip = raw.match(/<span class="chip">([^<]*)</);
    var gh = raw.match(/<a class="tool-link" href="([^"]*)"/);
    var pdf = raw.match(/<a class="tool-link tool-pdf" href="([^"]*)"/);
    return {
      name: name, version: ver ? stripTags(ver[1]) : "",
      description: desc ? stripTags(desc[1]) : "",
      cats: attr(raw, "data-cats"), search: attr(raw, "data-search"),
      ratingSlug: attr(raw, "data-rating-slug"),
      ratingTitle: attr(raw, "data-rating-title"),
      chip: chip ? decodeHtml(chip[1]).trim() : "",
      repoUrl: gh ? decodeHtml(gh[1]) : "",
      pdfPath: pdf ? decodeHtml(pdf[1]) : "",
      raw: raw, start: a.start, end: a.end
    };
  }
  function parseTools(html) {
    html = String(html);
    return articles(html, sectionRange(html, "tools"), "tool-row")
      .map(parseToolRow);
  }
  function buildToolRow(tool, index) {
    var cats = tool.cats || "utilities";
    var primary = cats.split(/\s+/)[0];
    var chip = tool.chip || CATEGORIES[primary] || "Utilities";
    var search = (tool.name + " " + tool.description + " " +
      cats).toLowerCase();
    var slug = tool.ratingSlug || slugify(tool.name);
    var lines = [
      '<article class="tool-row" data-cats="' + escapeHtml(cats) +
        '" data-search="' + escapeHtml(search) +
        '" data-rating-slug="' + escapeHtml(slug) +
        '" data-rating-title="' + escapeHtml(tool.name) + '">',
      '      <span class="tool-no">' + pad2(index + 1) + "</span>",
      '      <div class="tool-main"><h3>' + escapeHtml(tool.name) +
        (tool.version ? ' <span class="ver">' +
          escapeHtml(tool.version) + "</span>" : "") +
        "</h3><p>" + escapeHtml(tool.description) + "</p></div>",
      '      <span class="chip">' + escapeHtml(chip) + "</span>"
    ];
    if (tool.repoUrl) {
      lines.push('      <a class="tool-link" href="' +
        escapeHtml(tool.repoUrl) +
        '" target="_blank" rel="noopener noreferrer" aria-label="Open ' +
        escapeHtml(tool.name) + ' on GitHub">GitHub ↗</a>');
    }
    if (tool.pdfPath) {
      lines.push('     <a class="tool-link tool-pdf" href="' +
        escapeHtml(tool.pdfPath) +
        '" target="_blank" rel="noopener noreferrer" aria-label="Open ' +
        escapeHtml(tool.name) + ' PDF guide">PDF Guide ↗</a>');
    }
    lines.push("    </article>");
    return lines.join("\n");
  }
  function renumberTools(html) {
    var tools = parseTools(html), out = html;
    for (var i = tools.length - 1; i >= 0; i--) {
      var raw = tools[i].raw.replace(
        /<span class="tool-no">[^<]*<\/span>/,
        '<span class="tool-no">' + pad2(i + 1) + "</span>");
      out = out.slice(0, tools[i].start) + raw + out.slice(tools[i].end);
    }
    return out;
  }
  function validateTool(tool) {
    if (!String(tool.name || "").trim()) return "Tool-এর নাম দাও।";
    if (!String(tool.description || "").trim())
      return "Tool-এর ছোট বর্ণনা দাও।";
    if (tool.repoUrl && !/^https:\/\/github\.com\/[^\s"'<>]+$/
        .test(tool.repoUrl))
      return "GitHub link ঠিক নেই (https://github.com/... দাও)।";
    if (tool.pdfPath && !/^pdfs\/[A-Za-z0-9._-]+\.pdf$/
        .test(tool.pdfPath))
      return "PDF path হবে pdfs/name.pdf এই রকম।";
    if (tool.cats && !tool.cats.split(/\s+/).every(function (c) {
      return CATEGORIES[c];
    })) return "Category ঠিক নেই।";
    return "";
  }
  function cleanTool(tool) {
    return {
      name: String(tool.name || "").trim(),
      version: String(tool.version || "").trim(),
      description: String(tool.description || "").trim(),
      cats: String(tool.cats || "utilities").trim(),
      chip: String(tool.chip || "").trim(),
      repoUrl: String(tool.repoUrl || "").trim(),
      pdfPath: String(tool.pdfPath || "").trim(),
      ratingSlug: String(tool.ratingSlug || "").trim()
    };
  }
  function addTool(html, tool) {
    html = String(html); tool = cleanTool(tool);
    var err = validateTool(tool);
    if (err) throw new Error(err);
    var tools = parseTools(html);
    if (tools.some(function (t) {
      return t.name.toLowerCase() === tool.name.toLowerCase() ||
        (tool.repoUrl && t.repoUrl === tool.repoUrl);
    })) throw new Error("এই tool আগেই আছে।");
    var last = tools[tools.length - 1];
    if (!last) throw new Error("Tool list পাওয়া যায়নি।");
    var out = html.slice(0, last.end) + "\n" +
      buildToolRow(tool, tools.length) + html.slice(last.end);
    var counted = updateToolCounts(out, tools.length, tools.length + 1);
    return { html: counted.html, from: tools.length,
      to: tools.length + 1,
      summary: ["নতুন tool যোগ হবে: " + tool.name,
        "Tool count: " + tools.length + " → " + (tools.length + 1)] };
  }
  function updateTool(html, index, tool) {
    html = String(html); tool = cleanTool(tool);
    var err = validateTool(tool);
    if (err) throw new Error(err);
    var tools = parseTools(html), cur = tools[index];
    if (!cur) throw new Error("Tool খুঁজে পাওয়া যায়নি।");
    if (!tool.ratingSlug && cur.name === tool.name)
      tool.ratingSlug = cur.ratingSlug;
    var out = html.slice(0, cur.start) + buildToolRow(tool, index) +
      html.slice(cur.end);
    return { html: out,
      summary: ["Tool আপডেট হবে: " + tool.name] };
  }
  function deleteTool(html, index, alsoPdfCard) {
    html = String(html);
    var tools = parseTools(html), cur = tools[index];
    if (!cur) throw new Error("Tool খুঁজে পাওয়া যায়নি।");
    if (tools.length < 2) throw new Error("শেষ tool মোছা যাবে না।");
    var out = html.slice(0, cur.start) + html.slice(cur.end);
    out = renumberTools(out);
    var pdfRemoved = false, pdfFrom = 0, pdfTo = 0;
    if (alsoPdfCard && cur.pdfPath) {
      var pdfs = parsePdfCards(out);
      pdfFrom = pdfs.length;
      var at = -1;
      pdfs.forEach(function (p, i) {
        if (p.pdfPath === cur.pdfPath) at = i;
      });
      if (at >= 0) {
        out = deletePdfCard(out, at).html;
        pdfRemoved = true; pdfTo = pdfFrom - 1;
      }
    }
    var counted = updateToolCounts(out, tools.length, tools.length - 1);
    return { html: counted.html, from: tools.length,
      to: tools.length - 1, tool: cur, pdfRemoved: pdfRemoved,
      summary: ["Tool মুছে যাবে: " + cur.name,
        "Tool count: " + tools.length + " → " + (tools.length - 1),
        pdfRemoved ? "তার PDF card-ও মুছে যাবে (" + pdfFrom +
          " → " + pdfTo + ")" : "PDF card থাকবে"] };
  }
  function reorderTool(html, index, dir) {
    html = String(html);
    var tools = parseTools(html), j = index + (dir < 0 ? -1 : 1);
    if (!tools[index] || j < 0 || j >= tools.length)
      throw new Error("আর সরানো যাবে না।");
    var a = tools[Math.min(index, j)], b = tools[Math.max(index, j)];
    var out = html.slice(0, a.start) + b.raw +
      html.slice(a.end, b.start) + a.raw + html.slice(b.end);
    return { html: renumberTools(out),
      summary: [tools[index].name + " " +
        (dir < 0 ? "উপরে" : "নিচে") + " সরবে"] };
  }

  /* ---------- PDF guides (article.pdf-card) ---------- */
  var PDF_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 ' +
    '2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>' +
    '<path d="M9 13h6M9 17h6"/></svg>';
  function parsePdfCards(html) {
    html = String(html);
    return articles(html, sectionRange(html, "pdf-guides"), "pdf-card")
      .map(function (a) {
        var h3 = a.raw.match(/<h3>([\s\S]*?)<\/h3>/);
        var ver = h3 && h3[1].match(/<span class="ver">([^<]*)<\/span>/);
        var p = a.raw.match(/<\/h3>\s*<p>([\s\S]*?)<\/p>/);
        var link = a.raw.match(
          /<a class="pdf-download" href="([^"]*)"/);
        var tags = [], tm, tre = /<span class="chip">([^<]*)</g;
        while ((tm = tre.exec(a.raw))) tags.push(decodeHtml(tm[1]).trim());
        return {
          name: h3 ? stripTags(h3[1].replace(
            /<span class="ver">[\s\S]*?<\/span>/, "")) : "",
          version: ver ? stripTags(ver[1]) : "",
          description: p ? stripTags(p[1]) : "",
          tags: tags, pdfPath: link ? decodeHtml(link[1]) : "",
          raw: a.raw, start: a.start, end: a.end
        };
      });
  }
  function buildPdfCard(card, index) {
    var tags = (card.tags && card.tags.length ? card.tags
      : ["PDF Guide", "Free PDF"]).map(function (t) {
        return '<span class="chip">' + escapeHtml(t) + "</span>";
      }).join("");
    return [
      '<article class="pdf-card reveal" style="--d:' +
        ((index % 8) * 70) + 'ms">',
      '      <div class="pdf-card-top"><span class="pdf-icon">' +
        PDF_ICON + '</span><span class="tool-no">' + pad2(index + 1) +
        "</span></div>",
      "      <h3>" + escapeHtml(card.name) +
        (card.version ? ' <span class="ver">' +
          escapeHtml(card.version) + "</span>" : "") + "</h3>",
      "      <p>" + escapeHtml(card.description ||
        "PDF Guide — Bengali + English") + "</p>",
      '      <div class="pdf-tags">' + tags + "</div>",
      '      <a class="pdf-download" href="' +
        escapeHtml(card.pdfPath) +
        '" target="_blank" rel="noopener noreferrer">Download PDF ↗</a>',
      "    </article>"
    ].join("\n");
  }
  function renumberPdfCards(html) {
    var cards = parsePdfCards(html), out = html;
    for (var i = cards.length - 1; i >= 0; i--) {
      var raw = cards[i].raw.replace(
        /<span class="tool-no">[^<]*<\/span>/,
        '<span class="tool-no">' + pad2(i + 1) + "</span>");
      out = out.slice(0, cards[i].start) + raw + out.slice(cards[i].end);
    }
    return out;
  }
  function validatePdfCard(card) {
    if (!String(card.name || "").trim()) return "PDF-এর নাম দাও।";
    if (!/^pdfs\/[A-Za-z0-9._-]+\.pdf$/.test(card.pdfPath || ""))
      return "PDF path হবে pdfs/name.pdf এই রকম।";
    return "";
  }
  function addPdfCard(html, card) {
    html = String(html);
    var err = validatePdfCard(card);
    if (err) throw new Error(err);
    var cards = parsePdfCards(html), last = cards[cards.length - 1];
    if (!last) throw new Error("PDF list পাওয়া যায়নি।");
    if (cards.some(function (c) { return c.pdfPath === card.pdfPath; }))
      throw new Error("এই PDF card আগেই আছে।");
    var out = html.slice(0, last.end) + "\n" +
      buildPdfCard(card, cards.length) + html.slice(last.end);
    var counted = updatePdfCounts(out, cards.length, cards.length + 1);
    return { html: counted.html, from: cards.length,
      to: cards.length + 1,
      summary: ["নতুন PDF card যোগ হবে: " + card.name,
        "PDF count: " + cards.length + " → " + (cards.length + 1)] };
  }
  function updatePdfCard(html, index, card) {
    html = String(html);
    var err = validatePdfCard(card);
    if (err) throw new Error(err);
    var cards = parsePdfCards(html), cur = cards[index];
    if (!cur) throw new Error("PDF card খুঁজে পাওয়া যায়নি।");
    if (!card.tags || !card.tags.length) card.tags = cur.tags;
    var out = html.slice(0, cur.start) + buildPdfCard(card, index) +
      html.slice(cur.end);
    return { html: out, summary: ["PDF card আপডেট হবে: " + card.name] };
  }
  function deletePdfCard(html, index) {
    html = String(html);
    var cards = parsePdfCards(html), cur = cards[index];
    if (!cur) throw new Error("PDF card খুঁজে পাওয়া যায়নি।");
    var out = html.slice(0, cur.start) + html.slice(cur.end);
    out = renumberPdfCards(out);
    var counted = updatePdfCounts(out, cards.length, cards.length - 1);
    return { html: counted.html, from: cards.length,
      to: cards.length - 1, card: cur,
      summary: ["PDF card মুছে যাবে: " + cur.name,
        "PDF count: " + cards.length + " → " + (cards.length - 1)] };
  }

  /* ---------- FAQ (<details> in #faq) ---------- */
  function faqRange(html) {
    var r = sectionRange(html, "faq");
    var seg = html.slice(r.start, r.end);
    var at = seg.indexOf('<div class="faq">');
    if (at < 0) throw new Error("FAQ list পাওয়া যায়নি।");
    return { start: r.start + at, end: r.end };
  }
  function parseFaqs(html) {
    html = String(html);
    var r = faqRange(html), seg = html.slice(r.start, r.end);
    var out = [], m, re = /<details>([\s\S]*?)<\/details>/g;
    while ((m = re.exec(seg))) {
      var q = m[1].match(/<summary>([\s\S]*?)<\/summary>/);
      var a = m[1].match(/<\/summary><p>([\s\S]*?)<\/p>/);
      out.push({ question: q ? stripTags(q[1]) : "",
        answer: a ? stripTags(a[1]) : "", raw: m[0],
        start: r.start + m.index,
        end: r.start + m.index + m[0].length });
    }
    return out;
  }

  /* Keep FAQ structured data (JSON-LD) in sync with visible FAQ. */
  function syncFaqJsonLd(html) {
    var faqs = parseFaqs(html);
    return html.replace(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
      function (whole, body) {
        try {
          var data = JSON.parse(body);
          var graph = data["@graph"] || [data];
          var page = graph.filter(function (n) {
            return n && n["@type"] === "FAQPage";
          })[0];
          if (!page) return whole;
          page.mainEntity = faqs.map(function (f) {
            return { "@type": "Question", name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer } };
          });
          return '<script type="application/ld+json">' +
            JSON.stringify(data) + "<\/script>";
        } catch (e) { return whole; }
      });
  }
  function buildFaq(faq) {
    return "<details><summary>" + escapeHtml(faq.question) +
      "</summary><p>" + escapeHtml(faq.answer) + "</p></details>";
  }
  function validateFaq(faq) {
    if (!String(faq.question || "").trim()) return "প্রশ্নটা লেখো।";
    if (!String(faq.answer || "").trim()) return "উত্তরটা লেখো।";
    return "";
  }
  function addFaq(html, faq) {
    html = String(html);
    var err = validateFaq(faq);
    if (err) throw new Error(err);
    var faqs = parseFaqs(html), last = faqs[faqs.length - 1];
    if (!last) throw new Error("FAQ list পাওয়া যায়নি।");
    return { html: syncFaqJsonLd(html.slice(0, last.end) +
        buildFaq(faq) + html.slice(last.end)),
      summary: ["নতুন FAQ যোগ হবে: " + faq.question] };
  }
  function updateFaq(html, index, faq) {
    html = String(html);
    var err = validateFaq(faq);
    if (err) throw new Error(err);
    var faqs = parseFaqs(html), cur = faqs[index];
    if (!cur) throw new Error("FAQ খুঁজে পাওয়া যায়নি।");
    return { html: syncFaqJsonLd(html.slice(0, cur.start) +
        buildFaq(faq) + html.slice(cur.end)),
      summary: ["FAQ আপডেট হবে: " + faq.question] };
  }
  function deleteFaq(html, index) {
    html = String(html);
    var faqs = parseFaqs(html), cur = faqs[index];
    if (!cur) throw new Error("FAQ খুঁজে পাওয়া যায়নি।");
    return { html: syncFaqJsonLd(
        html.slice(0, cur.start) + html.slice(cur.end)), faq: cur, summary: ["FAQ মুছে যাবে: " + cur.question] };
  }
  function reorderFaq(html, index, dir) {
    html = String(html);
    var faqs = parseFaqs(html), j = index + (dir < 0 ? -1 : 1);
    if (!faqs[index] || j < 0 || j >= faqs.length)
      throw new Error("আর সরানো যাবে না।");
    var a = faqs[Math.min(index, j)], b = faqs[Math.max(index, j)];
    return { html: syncFaqJsonLd(html.slice(0, a.start) + b.raw +
        html.slice(a.end, b.start) + a.raw + html.slice(b.end)),
      summary: ["FAQ সরবে: " + faqs[index].question] };
  }

  /* ---------- hero + about (safe single fields) ---------- */
  function parseHero(html) {
    html = String(html);
    var avail = html.match(
      /<span class="avail"><span class="dot"><\/span>\s*([^<]*)<\/span>/);
    var lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/);
    var title = html.match(/<p class="title">([\s\S]*?)<\/p>/);
    if (!lead) throw new Error("Hero লেখা পাওয়া যায়নি।");
    return { availability: avail ? stripTags(avail[1]) : "",
      title: title ? stripTags(title[1]) : "",
      lead: stripTags(lead[1]) };
  }
  function updateHero(html, hero) {
    html = String(html);
    if (!String(hero.lead || "").trim())
      throw new Error("Hero-এর মূল লেখা খালি রাখা যাবে না।");
    var out = html.replace(/<p class="lead">[\s\S]*?<\/p>/,
      '<p class="lead">' + escapeHtml(hero.lead.trim()) + "</p>");
    if (out === html) throw new Error("Hero লেখা বদলানো যায়নি।");
    if (hero.availability && hero.availability.trim()) {
      out = out.replace(
        /(<span class="avail"><span class="dot"><\/span>)[^<]*(<\/span>)/,
        "$1 " + escapeHtml(hero.availability.trim()) + "$2");
    }
    if (hero.title && hero.title.trim()) {
      out = out.replace(/<p class="title">[\s\S]*?<\/p>/,
        '<p class="title">' + escapeHtml(hero.title.trim()) + "</p>");
    }
    return { html: out, summary: ["Hero লেখা আপডেট হবে"] };
  }
  function aboutRange(html) {
    var at = html.indexOf('<div class="profile-intro">');
    if (at < 0) throw new Error("About লেখা পাওয়া যায়নি।");
    var end = html.indexOf('<p class="profile-signature">', at);
    if (end < 0) throw new Error("About লেখা পাওয়া যায়নি।");
    return { start: at, end: end };
  }
  function parseAbout(html) {
    html = String(html);
    var r = aboutRange(html), seg = html.slice(r.start, r.end);
    var out = [], m, re = /<p>([\s\S]*?)<\/p>/g;
    while ((m = re.exec(seg))) out.push(stripTags(m[1]));
    if (!out.length) throw new Error("About লেখা পাওয়া যায়নি।");
    return out;
  }
  function updateAbout(html, paras) {
    html = String(html);
    var clean = (paras || []).map(function (p) {
      return String(p || "").trim();
    }).filter(Boolean);
    if (!clean.length)
      throw new Error("About লেখা খালি রাখা যাবে না।");
    var r = aboutRange(html), seg = html.slice(r.start, r.end);
    var i = 0, seen = 0;
    var newSeg = seg.replace(/<p>[\s\S]*?<\/p>/g, function () {
      seen++;
      if (i < clean.length) return "<p>" + escapeHtml(clean[i++]) + "</p>";
      return "";
    });
    while (i < clean.length) {
      newSeg += "      <p>" + escapeHtml(clean[i++]) + "</p>\n";
    }
    return { html: html.slice(0, r.start) + newSeg + html.slice(r.end),
      summary: ["About লেখা আপডেট হবে (" + clean.length +
        " paragraph)"] };
  }
  function replaceTelegram(html, username) {
    html = String(html);
    var user = String(username || "").trim().replace(/^@/, "");
    if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(user))
      throw new Error("Telegram username ঠিক নেই।");
    var hits = html.split("Hunter_1B4H14").length - 1;
    if (!hits) throw new Error("আগের Telegram username পাওয়া যায়নি।");
    return { html: html.split("Hunter_1B4H14").join(user), hits: hits,
      summary: ["Personal Telegram বদলাবে: @" + user +
        " (" + hits + " জায়গায়)"] };
  }

  /* ---------- data/site.json: notice, cards, promo ---------- */
  function cleanSiteData(data) {
    var out = JSON.parse(JSON.stringify(data || {}));
    if (out.hero) delete out.hero.motto;
    if (out.texts) delete out.texts.footerMotto;
    if (!Array.isArray(out.noticeCards)) {
      out.noticeCards = (out.noticeCard && out.noticeCard.enabled)
        ? [out.noticeCard] : [];
    }
    if (!Array.isArray(out.promoCodes)) out.promoCodes = [];
    if (!out.notice || typeof out.notice !== "object") out.notice = {};
    return out;
  }
  function validateNotice(notice) {
    if (notice.enabled && !String(notice.text || "").trim())
      return "Notice চালু রাখলে লেখা দিতে হবে।";
    if (notice.linkUrl &&
        !/^https:\/\/[^\s"'<>]+$/.test(notice.linkUrl))
      return "Notice-এর link https:// দিয়ে শুরু হতে হবে।";
    return "";
  }
  function cleanNoticeCard(card) {
    return {
      enabled: card.enabled !== false,
      name: String(card.name || "").trim(),
      badge: String(card.badge || "").trim(),
      description: String(card.description || "").trim(),
      image: String(card.image || "").trim(),
      telegramUsername: String(card.telegramUsername || "")
        .trim().replace(/^@/, ""),
      contactLabel: String(card.contactLabel || "").trim() ||
        "Contact on Telegram",
      toolChoice: String(card.toolChoice || "").trim(),
      customName: String(card.customName || "").trim()
    };
  }
  function validateNoticeCard(card) {
    if (!card.name) return "Card-এর নাম দাও।";
    if (card.telegramUsername &&
        !/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(card.telegramUsername))
      return "Telegram username ঠিক নেই।";
    if (card.image && !(/^(assets\/)?[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i
        .test(card.image) || /^https:\/\/[^\s"'<>]+$/.test(card.image)))
      return "ছবির path ঠিক নেই (assets/name.jpg এই রকম দাও)।";
    return "";
  }
  var PROMO_APPLIES = { course: "Course", tool: "Tool",
    both: "Course & Tools" };
  function normalizePromoCode(code) {
    return String(code || "").trim().toUpperCase().replace(/\s+/g, "");
  }
  function cleanPromo(promo) {
    return {
      code: normalizePromoCode(promo.code),
      appliesTo: promo.appliesTo,
      discountType: promo.discountType,
      discountValue: Number(promo.discountValue),
      description: String(promo.description || "").trim(),
      expiry: String(promo.expiry || ""),
      note: String(promo.note || "").trim(),
      active: promo.active !== false
    };
  }
  function validatePromo(promo) {
    if (!/^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(promo.code))
      return "Promo code ৩–৩০ অক্ষরের হবে (যেমন DARK20)।";
    if (!PROMO_APPLIES[promo.appliesTo])
      return "Promo code কার জন্য, বেছে নাও।";
    if (!isFinite(promo.discountValue) || promo.discountValue <= 0)
      return "Discount-এর পরিমাণ ০-এর বেশি হবে।";
    if (promo.discountType === "percent" && promo.discountValue > 100)
      return "Percent discount সর্বোচ্চ ১০০% হবে।";
    if (promo.expiry && !/^\d{4}-\d{2}-\d{2}$/.test(promo.expiry))
      return "Expiry date ঠিক নেই।";
    return "";
  }
  function friendlyError(e) {
    var detail = e && e.status
      ? " (GitHub: HTTP " + e.status + " — " + e.message + ")" : "";
    if (e && (e.status === 401 || e.status === 403)) {
      return "Token দিয়ে লেখা যাচ্ছে না — token-এ Contents " +
        "Read and write permission নেই, বা মেয়াদ শেষ। " +
        "নতুন token বানিয়ে আবার login করো।" + detail;
    }
    if (e && e.status === 404) {
      return "GitHub-এ পাওয়া যায়নি। Token-এ এই repo-র access " +
        "দেওয়া আছে কিনা দেখো।" + detail;
    }
    if (e && e.status === 409) {
      return "ওয়েবসাইট অন্য জায়গা থেকে বদলে গেছে। আবার চেষ্টা করো।" +
        detail;
    }
    return "সমস্যা হয়েছে: " + ((e && e.message) || e) + detail;
  }

  var logic = {
    OWNER: OWNER, REPO: REPO, BRANCH: BRANCH,
    CATEGORIES: CATEGORIES, PROMO_APPLIES: PROMO_APPLIES,
    escapeHtml: escapeHtml, decodeHtml: decodeHtml,
    stripTags: stripTags, slugify: slugify,
    updateToolCounts: updateToolCounts,
    updatePdfCounts: updatePdfCounts,
    parseTools: parseTools, buildToolRow: buildToolRow,
    validateTool: validateTool, addTool: addTool,
    updateTool: updateTool, deleteTool: deleteTool,
    reorderTool: reorderTool,
    parsePdfCards: parsePdfCards, buildPdfCard: buildPdfCard,
    validatePdfCard: validatePdfCard, addPdfCard: addPdfCard,
    updatePdfCard: updatePdfCard, deletePdfCard: deletePdfCard,
    parseFaqs: parseFaqs, addFaq: addFaq, updateFaq: updateFaq,
    deleteFaq: deleteFaq, reorderFaq: reorderFaq,
    parseHero: parseHero, updateHero: updateHero,
    parseAbout: parseAbout, updateAbout: updateAbout,
    replaceTelegram: replaceTelegram,
    cleanSiteData: cleanSiteData, validateNotice: validateNotice,
    cleanNoticeCard: cleanNoticeCard,
    validateNoticeCard: validateNoticeCard,
    normalizePromoCode: normalizePromoCode,
    cleanPromo: cleanPromo, validatePromo: validatePromo,
    friendlyError: friendlyError
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = logic;
  }
  global.AdminLogic = logic;
  if (typeof document === "undefined") return;

  /* ================= browser UI ================= */
  var $ = function (id) { return document.getElementById(id); };
  var esc = escapeHtml;
  var PREVIEW = !!global.__PREVIEW__;
  var token = "";
  try { token = sessionStorage.getItem("di-admin-token") || ""; }
  catch (e) {}
  var indexHtml = "", siteData = null, busyCount = 0;

  function show(id, on) { $(id).style.display = on ? "" : "none"; }
  function busy(on, text) {
    busyCount = Math.max(0, busyCount + (on ? 1 : -1));
    show("loading", busyCount > 0);
    if (text) $("loadingText").textContent = text;
  }
  function popup(ok, title, text) {
    $("popupIcon").textContent = ok ? "✅" : "⚠️";
    $("popupTitle").textContent = title;
    $("popupText").textContent = text;
    show("popup", true);
  }
  $("popupClose").addEventListener("click", function () {
    show("popup", false);
  });

  /* ---------- GitHub API ---------- */
  function api(path, options) {
    options = options || {};
    return fetch("https://api.github.com" + path, {
      method: options.method || "GET",
      headers: {
        "Authorization": "Bearer " + token,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      },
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
  function b64decodeUtf8(b64) {
    var bin = atob(String(b64).replace(/\n/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }
  function b64encodeUtf8(text) {
    var bytes = new TextEncoder().encode(text), bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }
  function getFile(path) {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path +
      "?ref=" + BRANCH).then(function (d) {
        return { text: b64decodeUtf8(d.content), sha: d.sha };
      });
  }
  /* One atomic commit for 1+ files; retry once if head moved. */
  function commitFiles(paths, transform, message, retried) {
    var files = {};
    return Promise.all(paths.map(function (p) {
      return getFile(p).then(function (f) { files[p] = f.text; },
        function (e) {
          if (e.status === 404) { files[p] = null; return; }
          throw e;
        });
    })).then(function () {
      var updates = transform(files);
      return api("/repos/" + OWNER + "/" + REPO +
        "/git/ref/heads/" + BRANCH).then(function (ref) {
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

  /* ---------- save helpers (preview = local only) ---------- */
  function done(okTitle, summary) {
    popup(true, okTitle, (PREVIEW
      ? "PREVIEW — আসল ওয়েবসাইটে কিছু save হয়নি।\n" : "") +
      (summary || []).join("\n"));
    renderAll();
  }
  function fail(e) { popup(false, "Save হয়নি ⚠️", friendlyError(e)); }
  function saveIndex(transform, message, okTitle) {
    var result;
    try { result = transform(indexHtml); }
    catch (e) { fail(e); return Promise.resolve(); }
    if (PREVIEW) {
      indexHtml = result.html; done(okTitle, result.summary);
      return Promise.resolve();
    }
    busy(true, "Save হচ্ছে…");
    return commitFiles(["index.html"], function (files) {
      var fresh = transform(files["index.html"]);
      result = fresh;
      return { "index.html": fresh.html };
    }, message).then(function () {
      return getFile("index.html");
    }).then(function (f) {
      indexHtml = f.text; done(okTitle, result.summary);
    }).catch(fail).then(function () { busy(false); });
  }
  function saveSiteData(mutator, message, okTitle) {
    var summary;
    try {
      var draft = cleanSiteData(siteData);
      summary = mutator(draft) || [];
      if (PREVIEW) { siteData = draft; done(okTitle, summary);
        return Promise.resolve(); }
    } catch (e) { fail(e); return Promise.resolve(); }
    busy(true, "Save হচ্ছে…");
    return commitFiles(["data/site.json"], function (files) {
      var fresh = cleanSiteData(JSON.parse(files["data/site.json"]));
      summary = mutator(fresh) || [];
      siteData = fresh;
      return { "data/site.json":
        JSON.stringify(fresh, null, 2) + "\n" };
    }, message).then(function () {
      done(okTitle, summary);
    }).catch(fail).then(function () { busy(false); });
  }
  function saveFiles(updates, message, okTitle, summary) {
    if (PREVIEW) { done(okTitle, summary); return Promise.resolve(); }
    busy(true, "Upload হচ্ছে…");
    return commitFiles(Object.keys(updates), function () {
      return updates;
    }, message).then(function () {
      done(okTitle, summary);
    }).catch(fail).then(function () { busy(false); });
  }

  /* ---------- navigation ---------- */
  function go(view) {
    document.querySelectorAll(".view").forEach(function (v) {
      v.style.display = v.id === "view-" + view ? "" : "none";
    });
    window.scrollTo(0, 0);
  }
  document.querySelectorAll("[data-go]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      go(btn.getAttribute("data-go"));
    });
  });

  /* ---------- generic form + confirm sheets ---------- */
  var formSubmit = null, confirmYes = null;
  function openForm(title, fields, submitLabel, onSubmit) {
    $("formTitle").textContent = title;
    $("formFields").innerHTML = fields.map(function (f) {
      var input;
      if (f.type === "select") {
        input = '<select id="f-' + f.id + '">' + f.options.map(
          function (o) {
            return '<option value="' + esc(o[0]) + '"' +
              (o[0] === f.value ? " selected" : "") + ">" +
              esc(o[1]) + "</option>";
          }).join("") + "</select>";
      } else if (f.type === "textarea") {
        input = '<textarea id="f-' + f.id + '" rows="' +
          (f.rows || 3) + '">' + esc(f.value || "") + "</textarea>";
      } else if (f.type === "checkbox") {
        input = '<input id="f-' + f.id + '" type="checkbox"' +
          (f.value ? " checked" : "") + ' class="check">';
      } else if (f.type === "file") {
        input = '<input id="f-' + f.id + '" type="file" accept="' +
          esc(f.accept || "") + '">';
      } else {
        input = '<input id="f-' + f.id + '" type="' +
          (f.type || "text") + '" value="' + esc(f.value || "") +
          '" placeholder="' + esc(f.placeholder || "") + '">';
      }
      return '<label class="field"><span>' + esc(f.label) + "</span>" +
        input + (f.help ? '<small>' + esc(f.help) + "</small>" : "") +
        "</label>";
    }).join("");
    $("formSubmit").textContent = submitLabel;
    formSubmit = function () {
      var values = {};
      fields.forEach(function (f) {
        var el = $("f-" + f.id);
        values[f.id] = f.type === "checkbox" ? el.checked
          : f.type === "file" ? (el.files && el.files[0]) || null
          : el.value;
      });
      show("formSheet", false);
      onSubmit(values);
    };
    show("formSheet", true);
  }
  $("formSubmit").addEventListener("click", function () {
    if (formSubmit) formSubmit();
  });
  $("formCancel").addEventListener("click", function () {
    show("formSheet", false);
  });
  function openConfirm(title, lines, yesLabel, onYes) {
    $("confirmTitle").textContent = title;
    $("confirmLines").innerHTML = lines.map(function (l) {
      return "<li>" + esc(l) + "</li>";
    }).join("");
    $("confirmYes").textContent = yesLabel;
    confirmYes = onYes;
    show("confirmSheet", true);
  }
  $("confirmYes").addEventListener("click", function () {
    show("confirmSheet", false);
    if (confirmYes) confirmYes();
  });
  $("confirmNo").addEventListener("click", function () {
    show("confirmSheet", false);
  });

  function rowHtml(title, sub, buttons) {
    return '<div class="row"><div class="row-main"><strong>' +
      esc(title) + "</strong><small>" + esc(sub) + "</small></div>" +
      '<div class="row-btns">' + buttons + "</div></div>";
  }
  function btn(act, i, label, cls) {
    return '<button type="button" class="mini ' + (cls || "") +
      '" data-act="' + act + '" data-i="' + i + '">' + label +
      "</button>";
  }
  function bindRows(containerId, handler) {
    $(containerId).addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (b) handler(b.getAttribute("data-act"),
        Number(b.getAttribute("data-i")));
    });
  }

  /* ---------- dashboard ---------- */
  function renderDashboard() {
    var tools = [], pdfs = [], faqs = [];
    try { tools = parseTools(indexHtml); } catch (e) {}
    try { pdfs = parsePdfCards(indexHtml); } catch (e) {}
    try { faqs = parseFaqs(indexHtml); } catch (e) {}
    $("statTools").textContent = tools.length;
    $("statPdfs").textContent = pdfs.length;
    $("statFaqs").textContent = faqs.length;
    $("statNotice").textContent = siteData && siteData.notice &&
      siteData.notice.enabled ? "চালু" : "বন্ধ";
    $("statCards").textContent = siteData
      ? (siteData.noticeCards || []).length : 0;
    $("statPromo").textContent = siteData
      ? (siteData.promoCodes || []).length : 0;
  }

  /* ---------- tools ---------- */
  function renderTools() {
    var q = ($("toolSearch").value || "").toLowerCase();
    var tools = parseTools(indexHtml);
    $("toolList").innerHTML = tools.map(function (t, i) {
      if (q && (t.name + " " + t.description).toLowerCase()
          .indexOf(q) < 0) return "";
      return rowHtml((i + 1) + ". " + t.name + " " + t.version,
        t.chip + " — " + t.description.slice(0, 70),
        btn("up", i, "↑") + btn("down", i, "↓") +
        btn("edit", i, "Edit") + btn("del", i, "Delete", "danger"));
    }).join("") || '<p class="empty">কিছু পাওয়া যায়নি।</p>';
  }
  $("toolSearch").addEventListener("input", renderTools);
  function toolForm(existing, index) {
    var cats = Object.keys(CATEGORIES).map(function (k) {
      return [k, CATEGORIES[k]];
    });
    openForm(existing ? "Tool edit করো" : "নতুন tool যোগ করো", [
      { id: "name", label: "Tool-এর নাম *",
        value: existing ? existing.name : "",
        placeholder: "যেমন: DARK-EXAMPLE" },
      { id: "version", label: "Version",
        value: existing ? existing.version : "",
        placeholder: "v1.0.0" },
      { id: "description", label: "ছোট বর্ণনা (English) *",
        type: "textarea", rows: 3,
        value: existing ? existing.description : "" },
      { id: "category", label: "Category", type: "select",
        options: cats,
        value: existing ? existing.cats.split(/\s+/)[0] : "utilities" },
      { id: "repoUrl", label: "GitHub link",
        value: existing ? existing.repoUrl : "",
        placeholder: "https://github.com/darkibrahim193-tech/..." },
      { id: "pdfPath", label: "PDF guide path",
        value: existing ? existing.pdfPath : "",
        placeholder: "pdfs/name.pdf",
        help: "PDF না থাকলে খালি রাখো।" }
    ], existing ? "Save করো" : "যোগ করো", function (v) {
      var tool = { name: v.name, version: v.version,
        description: v.description, repoUrl: v.repoUrl,
        pdfPath: v.pdfPath,
        cats: existing &&
          v.category === existing.cats.split(/\s+/)[0]
          ? existing.cats : v.category,
        chip: existing &&
          v.category === existing.cats.split(/\s+/)[0]
          ? existing.chip : CATEGORIES[v.category],
        ratingSlug: existing ? existing.ratingSlug : "" };
      if (existing) {
        saveIndex(function (html) {
          return updateTool(html, index, tool);
        }, "Admin panel: update tool " + tool.name, "Tool save হয়েছে ✅");
      } else {
        saveIndex(function (html) { return addTool(html, tool); },
          "Admin panel: add tool " + tool.name, "Tool যোগ হয়েছে ✅");
      }
    });
  }
  $("addToolBtn").addEventListener("click", function () {
    toolForm(null, -1);
  });
  bindRows("toolList", function (act, i) {
    var tools = parseTools(indexHtml), t = tools[i];
    if (!t) return;
    if (act === "edit") toolForm(t, i);
    else if (act === "up" || act === "down") {
      saveIndex(function (html) {
        return reorderTool(html, i, act === "up" ? -1 : 1);
      }, "Admin panel: reorder tool " + t.name, "সরানো হয়েছে ✅");
    } else if (act === "del") {
      openConfirm("⚠️ Tool delete করবে?", [
        t.name + " ওয়েবসাইট থেকে মুছে যাবে",
        "Tool count: " + tools.length + " → " + (tools.length - 1),
        t.pdfPath ? "তার PDF card-ও মুছে যাবে" : "PDF card নেই",
        "GitHub repo মুছবে না"
      ], "হ্যাঁ, delete করো", function () {
        saveIndex(function (html) { return deleteTool(html, i, true); },
          "Admin panel: delete tool " + t.name, "Delete হয়েছে ✅");
      });
    }
  });

  /* ---------- PDF guides ---------- */
  function renderPdfs() {
    var q = ($("pdfSearch").value || "").toLowerCase();
    var cards = parsePdfCards(indexHtml);
    $("pdfList").innerHTML = cards.map(function (c, i) {
      if (q && c.name.toLowerCase().indexOf(q) < 0) return "";
      return rowHtml((i + 1) + ". " + c.name + " " + c.version,
        c.pdfPath, btn("edit", i, "Edit") +
        btn("del", i, "Delete", "danger"));
    }).join("") || '<p class="empty">কিছু পাওয়া যায়নি।</p>';
  }
  $("pdfSearch").addEventListener("input", renderPdfs);
  function readFileBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () {
        resolve(String(r.result).split(",")[1]);
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  function pdfForm(existing, index) {
    openForm(existing ? "PDF card edit করো" : "নতুন PDF যোগ করো", [
      { id: "name", label: "PDF-এর নাম *",
        value: existing ? existing.name : "" },
      { id: "version", label: "Version",
        value: existing ? existing.version : "",
        placeholder: "v1.0.0" },
      { id: "description", label: "ছোট বর্ণনা",
        value: existing ? existing.description
          : "PDF Guide — Bengali + English" },
      { id: "pdfPath", label: "PDF path *",
        value: existing ? existing.pdfPath : "",
        placeholder: "pdfs/name.pdf" },
      { id: "file", label: "PDF file upload (ইচ্ছে হলে)",
        type: "file", accept: ".pdf,application/pdf",
        help: "File দিলে উপরের path-এ upload হবে।" }
    ], existing ? "Save করো" : "যোগ করো", function (v) {
      var card = { name: v.name, version: v.version,
        description: v.description, pdfPath: v.pdfPath.trim() };
      var apply = function (html) {
        return existing ? updatePdfCard(html, index, card)
          : addPdfCard(html, card);
      };
      if (!v.file) {
        saveIndex(apply, "Admin panel: " +
          (existing ? "update" : "add") + " PDF card " + card.name,
          "PDF save হয়েছে ✅");
        return;
      }
      if (v.file.size > 20 * 1024 * 1024) {
        popup(false, "Save হয়নি ⚠️", "PDF সর্বোচ্চ 20MB হবে।");
        return;
      }
      readFileBase64(v.file).then(function (b64) {
        var result;
        try { result = apply(indexHtml); }
        catch (e) { fail(e); return; }
        var updates = { "index.html": result.html };
        updates[card.pdfPath] = { base64: b64 };
        saveFiles(updates, "Admin panel: upload PDF " + card.name,
          "PDF upload হয়েছে ✅", result.summary).then(function () {
            indexHtml = result.html; renderAll();
          });
      }).catch(fail);
    });
  }
  $("addPdfBtn").addEventListener("click", function () {
    pdfForm(null, -1);
  });
  bindRows("pdfList", function (act, i) {
    var cards = parsePdfCards(indexHtml), c = cards[i];
    if (!c) return;
    if (act === "edit") pdfForm(c, i);
    else if (act === "del") {
      openConfirm("⚠️ PDF card delete করবে?", [
        c.name + " — card মুছে যাবে",
        "PDF count: " + cards.length + " → " + (cards.length - 1),
        "PDF file-টা repo-তে থেকে যাবে"
      ], "হ্যাঁ, delete করো", function () {
        saveIndex(function (html) { return deletePdfCard(html, i); },
          "Admin panel: delete PDF card " + c.name,
          "Delete হয়েছে ✅");
      });
    }
  });

  /* ---------- notice + cards ---------- */
  function renderNotice() {
    var n = (siteData && siteData.notice) || {};
    $("noticeEnabled").checked = !!n.enabled;
    $("noticeTag").value = n.tag || "";
    $("noticeStrong").value = n.strong || "";
    $("noticeText").value = n.text || "";
    $("noticeLinkLabel").value = n.linkLabel || "";
    $("noticeLinkUrl").value = n.linkUrl || "";
    var cards = (siteData && siteData.noticeCards) || [];
    $("cardList").innerHTML = cards.map(function (c, i) {
      return rowHtml(c.name || "(নাম নেই)",
        (c.enabled ? "চালু" : "বন্ধ") + " — " +
          (c.description || "").slice(0, 60),
        btn("edit", i, "Edit") + btn("del", i, "Delete", "danger"));
    }).join("") || '<p class="empty">কোনো card নেই।</p>';
  }
  $("saveNoticeBtn").addEventListener("click", function () {
    var notice = {
      enabled: $("noticeEnabled").checked,
      tag: $("noticeTag").value.trim(),
      strong: $("noticeStrong").value.trim(),
      text: $("noticeText").value,
      linkLabel: $("noticeLinkLabel").value.trim(),
      linkUrl: $("noticeLinkUrl").value.trim()
    };
    var err = validateNotice(notice);
    if (err) { popup(false, "Save হয়নি ⚠️", err); return; }
    saveSiteData(function (data) {
      data.notice = notice;
      return ["Notice " + (notice.enabled ? "চালু" : "বন্ধ") + " হবে"];
    }, "Admin panel: update notice", "Notice save হয়েছে ✅");
  });
  function cardForm(existing, index) {
    openForm(existing ? "Card edit করো" : "নতুন card যোগ করো", [
      { id: "name", label: "Card-এর নাম *",
        value: existing ? existing.name : "",
        placeholder: "যেমন: ISF Paid Version" },
      { id: "badge", label: "Badge (ছোট লেখা)",
        value: existing ? existing.badge : "",
        placeholder: "Paid Version" },
      { id: "description", label: "বর্ণনা", type: "textarea",
        rows: 3, value: existing ? existing.description : "" },
      { id: "image", label: "ছবির path",
        value: existing ? existing.image : "",
        placeholder: "assets/name.jpg" },
      { id: "telegramUsername", label: "Telegram username",
        value: existing ? existing.telegramUsername : "",
        placeholder: "Hunter_1B4H14" },
      { id: "enabled", label: "ওয়েবসাইটে দেখাবে",
        type: "checkbox", value: existing ? existing.enabled : true }
    ], existing ? "Save করো" : "যোগ করো", function (v) {
      var card = cleanNoticeCard(v);
      var err = validateNoticeCard(card);
      if (err) { popup(false, "Save হয়নি ⚠️", err); return; }
      saveSiteData(function (data) {
        if (existing) data.noticeCards[index] = card;
        else data.noticeCards.push(card);
        return ["Card save হবে: " + card.name];
      }, "Admin panel: save notice card " + card.name,
        "Card save হয়েছে ✅");
    });
  }
  $("addCardBtn").addEventListener("click", function () {
    cardForm(null, -1);
  });
  bindRows("cardList", function (act, i) {
    var cards = siteData.noticeCards || [], c = cards[i];
    if (!c) return;
    if (act === "edit") cardForm(c, i);
    else if (act === "del") {
      openConfirm("⚠️ Card delete করবে?",
        [c.name + " মুছে যাবে"], "হ্যাঁ, delete করো", function () {
          saveSiteData(function (data) {
            data.noticeCards.splice(i, 1);
            return ["Card মুছে গেছে: " + c.name];
          }, "Admin panel: delete notice card " + c.name,
            "Delete হয়েছে ✅");
        });
    }
  });

  /* ---------- promo codes ---------- */
  function renderPromo() {
    var codes = (siteData && siteData.promoCodes) || [];
    $("promoList").innerHTML = codes.map(function (p, i) {
      return rowHtml(p.code,
        (p.discountType === "percent" ? p.discountValue + "% off"
          : p.discountValue + " BDT off") + " — " +
          (PROMO_APPLIES[p.appliesTo] || "") +
          (p.active === false ? " (বন্ধ)" : ""),
        btn("edit", i, "Edit") + btn("del", i, "Delete", "danger"));
    }).join("") || '<p class="empty">কোনো promo code নেই।</p>';
  }
  function promoForm(existing, index) {
    openForm(existing ? "Promo code edit করো" : "নতুন promo code", [
      { id: "code", label: "Code *",
        value: existing ? existing.code : "",
        placeholder: "DARK20" },
      { id: "appliesTo", label: "কার জন্য", type: "select",
        options: [["course", "Course"], ["tool", "Tool"],
          ["both", "Course & Tools"]],
        value: existing ? existing.appliesTo : "both" },
      { id: "discountType", label: "Discount-এর ধরন",
        type: "select",
        options: [["percent", "Percent (%)"], ["bdt", "BDT (টাকা)"]],
        value: existing ? existing.discountType : "percent" },
      { id: "discountValue", label: "Discount-এর পরিমাণ *",
        type: "number",
        value: existing ? existing.discountValue : "" },
      { id: "description", label: "বর্ণনা",
        value: existing ? existing.description : "" },
      { id: "expiry", label: "শেষ তারিখ", type: "date",
        value: existing ? existing.expiry : "" },
      { id: "active", label: "চালু থাকবে", type: "checkbox",
        value: existing ? existing.active !== false : true }
    ], existing ? "Save করো" : "যোগ করো", function (v) {
      var promo = cleanPromo(v);
      var err = validatePromo(promo);
      if (err) { popup(false, "Save হয়নি ⚠️", err); return; }
      saveSiteData(function (data) {
        var dup = data.promoCodes.some(function (p, i) {
          return p.code === promo.code && i !== index;
        });
        if (dup) throw new Error("এই code আগেই আছে।");
        if (existing) data.promoCodes[index] = promo;
        else data.promoCodes.push(promo);
        return ["Promo code save হবে: " + promo.code];
      }, "Admin panel: save promo " + promo.code,
        "Promo save হয়েছে ✅");
    });
  }
  $("addPromoBtn").addEventListener("click", function () {
    promoForm(null, -1);
  });
  bindRows("promoList", function (act, i) {
    var codes = siteData.promoCodes || [], p = codes[i];
    if (!p) return;
    if (act === "edit") promoForm(p, i);
    else if (act === "del") {
      openConfirm("⚠️ Promo code delete করবে?",
        [p.code + " মুছে যাবে"], "হ্যাঁ, delete করো", function () {
          saveSiteData(function (data) {
            data.promoCodes.splice(i, 1);
            return ["Promo code মুছে গেছে: " + p.code];
          }, "Admin panel: delete promo " + p.code,
            "Delete হয়েছে ✅");
        });
    }
  });

  /* ---------- FAQ ---------- */
  function renderFaqs() {
    var faqs = parseFaqs(indexHtml);
    $("faqList").innerHTML = faqs.map(function (f, i) {
      return rowHtml(f.question, f.answer.slice(0, 70),
        btn("up", i, "↑") + btn("down", i, "↓") +
        btn("edit", i, "Edit") + btn("del", i, "Delete", "danger"));
    }).join("") || '<p class="empty">কোনো FAQ নেই।</p>';
  }
  function faqForm(existing, index) {
    openForm(existing ? "FAQ edit করো" : "নতুন FAQ যোগ করো", [
      { id: "question", label: "প্রশ্ন *",
        value: existing ? existing.question : "" },
      { id: "answer", label: "উত্তর *", type: "textarea", rows: 4,
        value: existing ? existing.answer : "" }
    ], existing ? "Save করো" : "যোগ করো", function (v) {
      if (existing) {
        saveIndex(function (html) { return updateFaq(html, index, v); },
          "Admin panel: update FAQ", "FAQ save হয়েছে ✅");
      } else {
        saveIndex(function (html) { return addFaq(html, v); },
          "Admin panel: add FAQ", "FAQ যোগ হয়েছে ✅");
      }
    });
  }
  $("addFaqBtn").addEventListener("click", function () {
    faqForm(null, -1);
  });
  bindRows("faqList", function (act, i) {
    var faqs = parseFaqs(indexHtml), f = faqs[i];
    if (!f) return;
    if (act === "edit") faqForm(f, i);
    else if (act === "up" || act === "down") {
      saveIndex(function (html) {
        return reorderFaq(html, i, act === "up" ? -1 : 1);
      }, "Admin panel: reorder FAQ", "সরানো হয়েছে ✅");
    } else if (act === "del") {
      openConfirm("⚠️ FAQ delete করবে?", [f.question],
        "হ্যাঁ, delete করো", function () {
          saveIndex(function (html) { return deleteFaq(html, i); },
            "Admin panel: delete FAQ", "Delete হয়েছে ✅");
        });
    }
  });

  /* ---------- texts: hero, about, telegram, logo ---------- */
  function renderTexts() {
    try {
      var hero = parseHero(indexHtml);
      $("heroAvailability").value = hero.availability;
      $("heroTitle").value = hero.title;
      $("heroLead").value = hero.lead;
    } catch (e) {}
    try {
      $("aboutText").value = parseAbout(indexHtml).join("\n\n");
    } catch (e) {}
  }
  $("saveHeroBtn").addEventListener("click", function () {
    saveIndex(function (html) {
      return updateHero(html, {
        availability: $("heroAvailability").value,
        title: $("heroTitle").value, lead: $("heroLead").value
      });
    }, "Admin panel: update hero text", "Hero save হয়েছে ✅");
  });
  $("saveAboutBtn").addEventListener("click", function () {
    var paras = $("aboutText").value.split(/\n\s*\n/);
    saveIndex(function (html) { return updateAbout(html, paras); },
      "Admin panel: update about text", "About save হয়েছে ✅");
  });
  $("saveTelegramBtn").addEventListener("click", function () {
    var user = $("telegramUser").value;
    openConfirm("Telegram বদলাবে?",
      ["Personal Telegram হবে: @" + user.trim().replace(/^@/, ""),
       "ওয়েবসাইটের সব জায়গায় বদলে যাবে"],
      "হ্যাঁ, বদলাও", function () {
        saveIndex(function (html) {
          return replaceTelegram(html, user);
        }, "Admin panel: update telegram", "Telegram save হয়েছে ✅");
      });
  });
  $("logoFile").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    openConfirm("Logo বদলাবে?",
      ["নতুন ছবিটা ওয়েবসাইটের সব logo-র জায়গায় বসবে"],
      "হ্যাঁ, বদলাও", function () {
        busy(true, "Logo তৈরি হচ্ছে…");
        var img = new Image();
        img.onload = function () {
          var updates = {}, sizes = [192, 480, 760], left = sizes.length;
          sizes.forEach(function (size) {
            var canvas = document.createElement("canvas");
            canvas.width = size; canvas.height = size;
            var ctx = canvas.getContext("2d");
            ctx.fillStyle = "#000"; ctx.fillRect(0, 0, size, size);
            var scale = Math.max(size / img.width, size / img.height);
            var w = img.width * scale, h = img.height * scale;
            ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
            updates["assets/official-logo-" + size + ".jpg"] = {
              base64: canvas.toDataURL("image/jpeg", 0.9).split(",")[1]
            };
            if (--left === 0) {
              busy(false);
              saveFiles(updates, "Admin panel: update logo",
                "Logo save হয়েছে ✅", ["নতুন logo বসেছে"]);
            }
          });
          URL.revokeObjectURL(img.src);
        };
        img.onerror = function () {
          busy(false);
          popup(false, "Save হয়নি ⚠️", "ছবিটা পড়া যায়নি।");
        };
        img.src = URL.createObjectURL(file);
      });
    this.value = "";
  });

  function renderAll() {
    renderDashboard(); renderTools(); renderPdfs();
    renderNotice(); renderPromo(); renderFaqs(); renderTexts();
  }

  /* ---------- login / load ---------- */
  function enterPanel() {
    show("loginBox", false); show("panel", true);
    go("dashboard"); renderAll();
  }
  function loadData() {
    busy(true, "ওয়েবসাইটের তথ্য আসছে…");
    return Promise.all([getFile("index.html"),
      getFile("data/site.json")]).then(function (files) {
      indexHtml = files[0].text;
      siteData = cleanSiteData(JSON.parse(files[1].text));
      enterPanel();
    }).finally(function () { busy(false); });
  }
  function verifyToken(candidate) {
    token = candidate;
    return api("/user").then(function (user) {
      if (!user || user.login !== OWNER) {
        throw new Error("এই token " + OWNER +
          " account-এর না। নিজের account-এর token দাও।");
      }
      return api("/repos/" + OWNER + "/" + REPO);
    }).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) {
        throw new Error("Token-এ লেখার permission নেই। Contents: " +
          "Read and write দিয়ে নতুন token বানাও।");
      }
    });
  }
  $("loginBtn").addEventListener("click", function () {
    var candidate = $("tokenInput").value.trim();
    if (!candidate) {
      $("loginMsg").textContent = "আগে token বসাও।";
      return;
    }
    $("loginMsg").textContent = "";
    busy(true, "Login হচ্ছে…");
    verifyToken(candidate).then(function () {
      try { sessionStorage.setItem("di-admin-token", token); }
      catch (e) {}
      $("tokenInput").value = "";
      return loadData();
    }).then(function () {
      popup(true, "Login হয়েছে ✅",
        "Token-এ লেখার permission আছে। এখন edit/delete করা যাবে।");
    }).catch(function (e) {
      token = "";
      $("loginMsg").textContent = friendlyError(e);
      popup(false, "Login হয়নি ⚠️", friendlyError(e));
    }).then(function () { busy(false); });
  });
  $("logoutBtn").addEventListener("click", function () {
    token = "";
    try { sessionStorage.removeItem("di-admin-token"); } catch (e) {}
    show("panel", false); show("loginBox", true);
  });

  if (PREVIEW) {
    indexHtml = global.__PREVIEW__.indexHtml;
    siteData = cleanSiteData(global.__PREVIEW__.siteData);
    show("previewBanner", true);
    enterPanel();
  } else if (token) {
    busy(true, "Login যাচাই হচ্ছে…");
    verifyToken(token).then(loadData).catch(function () {
      token = "";
      try { sessionStorage.removeItem("di-admin-token"); } catch (e) {}
    }).then(function () { busy(false); });
  }
})(typeof window !== "undefined" ? window : globalThis);
