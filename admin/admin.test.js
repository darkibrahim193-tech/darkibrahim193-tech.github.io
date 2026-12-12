"use strict";
/* Tests for admin panel pure logic. Run: node admin/admin.test.js
   (local only — not pushed to the website repo) */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const L = require("./admin.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok - " + name); }

const indexHtml = fs.readFileSync(
  path.join(__dirname, "..", "index.html"), "utf8");
const scriptJs = fs.readFileSync(
  path.join(__dirname, "..", "script.js"), "utf8");
const siteJson = JSON.parse(fs.readFileSync(
  path.join(__dirname, "..", "data", "site.json"), "utf8"));

t("escapeHtml blocks XSS", () => {
  assert.strictEqual(L.escapeHtml('<script>alert("x")</script>'),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  const card = L.buildToolCard({
    name: '<img src=x onerror=alert(1)>', version: "v1",
    category: "web", description: "<b>hi</b>",
    repoUrl: "https://github.com/darkibrahim193-tech/x",
    pdfPath: "", tags: ["<i>t</i>"], language: "Python", isNew: false
  });
  assert.ok(!card.includes("<img"), "no raw img tag");
  assert.ok(!card.includes("<b>hi</b>"), "no raw b tag");
});

t("validateAccount only allows MD", () => {
  assert.ok(L.validateAccount({ login: "darkibrahim193-tech" }).ok);
  assert.ok(!L.validateAccount({ login: "someone-else" }).ok);
  assert.ok(!L.validateAccount(null).ok);
  assert.ok(!L.validateAccount({}).ok);
});

t("validateRepoUrl", () => {
  assert.ok(L.validateRepoUrl(
    "https://github.com/darkibrahim193-tech/my-tool").ok);
  assert.ok(L.validateRepoUrl(
    "https://github.com/other/my-tool").ok); // any owner allowed
  assert.ok(!L.validateRepoUrl("http://github.com/darkibrahim193-tech/x").ok);
  assert.ok(!L.validateRepoUrl(
    "https://github.com/darkibrahim193-tech/x/extra").ok);
  assert.ok(!L.validateRepoUrl("javascript:alert(1)").ok);
});

t("normalizePdfPath", () => {
  assert.strictEqual(L.normalizePdfPath("pdfs/a-b.pdf").path, "pdfs/a-b.pdf");
  assert.strictEqual(L.normalizePdfPath(
    "https://darkibrahim193-tech.github.io/pdfs/a.pdf").path, "pdfs/a.pdf");
  assert.strictEqual(L.normalizePdfPath("").path, "");
  assert.ok(!L.normalizePdfPath("https://evil.com/x.pdf").ok);
  assert.ok(!L.normalizePdfPath("pdfs/../index.html").ok);
});

t("parseToolCount on real index = 35", () => {
  assert.strictEqual(L.parseToolCount(indexHtml), 35);
});

t("insertTool: card position, badge move, counts 35->36", () => {
  const tool = {
    name: "TEST-TOOL", version: "v1.0.0", category: "network",
    description: "A test tool.", tags: ["Network", "CLI"],
    repoUrl: "https://github.com/darkibrahim193-tech/test-tool",
    pdfPath: "pdfs/test-tool.pdf", pdfDescription: "Test guide.",
    language: "Python", isNew: true
  };
  const r = L.insertTool(indexHtml, tool);
  assert.strictEqual(r.from, 35);
  assert.strictEqual(r.to, 36);
  assert.strictEqual(L.parseToolCount(r.html), 36);
  // new card is last in project list, before wip strip
  const cardAt = r.html.indexOf("TEST-TOOL");
  const wipAt = r.html.indexOf("wip-strip");
  const iotAt = r.html.indexOf("DARK-RECON-FRAMEWORK");
  assert.ok(iotAt < cardAt && cardAt < wipAt, "card order");
  // exactly 2 New badges (tool + pdf), both on the new tool
  const badges = r.html.split('class="new-badge"').length - 1;
  assert.strictEqual(badges, 2);
  const iotH3 = r.html.slice(iotAt, iotAt + 200);
  assert.ok(!iotH3.includes("new-badge"), "previous badge removed");
  // PDF card inserted in pdf section
  const pdfAt = r.html.indexOf("pdfs/test-tool.pdf");
  const certAt = r.html.indexOf('id="skills"');
  assert.ok(pdfAt > 0 && pdfAt < certAt, "pdf card before skills");
  // counts updated everywhere, no stale 32-count phrases
  for (const stale of ["35 open-source security tools",
    "All 35 tools on this site", "All 35 free security tools",
    "Showing all 35 tools", "<dd>35</dd>"]) {
    assert.ok(!r.html.includes(stale), "stale: " + stale);
  }
  assert.ok(r.html.includes("36 open-source security tools"));
  // untouched: verification meta, mentor FB, ISF 1530
  assert.ok(r.html.includes("google-site-verification"));
  assert.ok(r.html.includes("61594039323174"));
  assert.ok(r.html.includes("1530"));
  assert.ok(!r.html.includes("61594594448616"));
});

t("insertTool without PDF and without New badge", () => {
  const r = L.insertTool(indexHtml, {
    name: "PLAIN-TOOL", version: "v2", category: "utilities",
    description: "Plain.", tags: [],
    repoUrl: "https://github.com/darkibrahim193-tech/plain-tool",
    pdfPath: "", language: "Python", isNew: false
  });
  // current badges stay (tool + pdf + resources guide)
  assert.strictEqual(r.html.split('class="new-badge"').length - 1, 3);
  assert.strictEqual(L.parseToolCount(r.html), 36);
});

t("insertTool rejects duplicate repo", () => {
  assert.throws(() => L.insertTool(indexHtml, {
    name: "DUP", version: "v1", category: "web", description: "x",
    tags: [], pdfPath: "", language: "Python", isNew: false,
    repoUrl: "https://github.com/darkibrahim193-tech/iot-camera-leak-finder"
  }), /আগেই/);
});

t("incrementScriptCounts 35->36", () => {
  const r = L.incrementScriptCounts(scriptJs, 35, 36);
  assert.strictEqual(r.hits, 2);
  assert.ok(!r.js.includes('"35 tools — all on GitHub"'));
  assert.ok(r.js.includes('"36 tools — all on GitHub"'));
});

t("validateNotice", () => {
  assert.strictEqual(L.validateNotice(siteJson.notice), "");
  assert.strictEqual(L.validateNotice(
    { enabled: false, text: "", linkUrl: "", linkLabel: "" }), "");
  assert.ok(L.validateNotice(
    { enabled: true, text: "", linkUrl: "", linkLabel: "" }));
  assert.ok(L.validateNotice({ enabled: true, text: "hi",
    linkUrl: "http://x.com", linkLabel: "hi" }));
  assert.ok(L.validateNotice({ enabled: true, text: "hi",
    linkUrl: "https://x.com", linkLabel: "missing" }));
});

t("site.json defaults reproduce current notice + hero", () => {
  assert.strictEqual(siteJson.notice.enabled, true);
  assert.strictEqual(siteJson.notice.tag, "Account Update");
  assert.ok(siteJson.notice.text.includes("all 35 tools"));
  assert.ok(indexHtml.includes(siteJson.hero.lead));
  assert.ok(indexHtml.includes(siteJson.notice.strong));
});


t("other-owner tool add with Developer credit", () => {
  const r = L.insertTool(indexHtml, {
    name: "FRIEND-TOOL", version: "v1.0.0", category: "web",
    description: "A friend's tool.", developer: "BLACK ZER0",
    tags: ["CLI"], language: "Python", isNew: true,
    repoUrl: "https://github.com/BLACK-ZER-0/friend-tool",
    pdfPath: "", pdfDescription: ""
  });
  assert.strictEqual(L.parseToolCount(r.html), 36);
  assert.ok(r.html.includes("Developer: BLACK ZER0."));
  assert.ok(r.html.includes('<span class="tag">Developer: BLACK ZER0</span>'));
  assert.ok(r.html.includes("https://github.com/BLACK-ZER-0/friend-tool"));
  const parsed = L.parseTools(r.html).find(
    (x) => x.name === "FRIEND-TOOL");
  assert.strictEqual(parsed.developer, "BLACK ZER0");
});

t("parseTools real index", () => {
  const tools = L.parseTools(indexHtml);
  assert.strictEqual(tools.length, 35);
  assert.strictEqual(tools[0].name, "SSL-INSPECTOR");
  const iot = tools.find((x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.ok(iot && !iot.isNew && iot.pdfPath.endsWith(".pdf"));
  const webscan = tools.find((x) => x.name === "DARK-WEBSCAN");
  assert.ok(webscan && !webscan.isNew && webscan.pdfPath.endsWith("dark-webscan-v3.5.0.pdf"));
  const recon = tools.find((x) => x.name === "DARK-RECON-FRAMEWORK");
  assert.ok(recon && !recon.isNew && recon.pdfPath.endsWith("dark-recon-framework-v4.0.6.pdf"));
  const wa = tools.find((x) => x.name === "DARK-WA-SHIELD");
  assert.ok(wa && wa.isNew && wa.pdfPath.endsWith("dark-wa-shield-v3.0.7.pdf"));
  const sbom = tools.find((x) => x.name === "SBOM-TRACKER");
  assert.strictEqual(sbom.developer, "BLACK ZER0");
  assert.strictEqual(L.parsePdfCards(indexHtml).length, 36); // 35 tool PDFs + 1 resources guide
});

t("updateTool edit + developer + pdf card sync", () => {
  const iot = L.parseTools(indexHtml).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  const r = L.updateTool(indexHtml, iot.repoUrl, {
    name: "IoT-CAMERA-LEAK-FINDER", version: "v3.3.0",
    category: "network", description: "Updated description.",
    developer: "DARK IBRAHIM", tags: ["IoT"], language: "Python",
    repoUrl: "https://github.com/someone-else/iot-fork",
    pdfPath: iot.pdfPath, pdfDescription: "Updated guide.", isNew: true
  });
  assert.ok(r.html.includes("v3.3.0"));
  assert.ok(r.html.includes("Developer: DARK IBRAHIM."));
  assert.ok(r.html.includes("someone-else/iot-fork"));
  assert.strictEqual(L.parseToolCount(r.html), 35);
  assert.ok(r.html.includes("google-site-verification"));
  assert.ok(r.html.includes("61594039323174"));
  assert.ok(r.html.includes("1530"));
});

t("deleteTool counts 35->34 + pdf card removed", () => {
  const iot = L.parseTools(indexHtml).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  const r = L.deleteTool(indexHtml, iot.repoUrl);
  assert.strictEqual(r.to, 34);
  assert.strictEqual(L.parseTools(r.html).length, 34);
  assert.strictEqual(L.parsePdfCards(r.html).length, 35);
  assert.ok(!r.html.includes("35 open-source security tools"));
  assert.ok(r.html.includes("34 open-source security tools"));
  assert.ok(r.html.includes("google-site-verification"));
  assert.ok(r.html.includes("61594039323174"));
  const scr = L.incrementScriptCounts(scriptJs, 35, 34);
  assert.ok(scr.js.includes('"34 tools — all on GitHub"'));
  const data = L.updateNoticeCount(siteJson, 35, 34);
  assert.ok(data.notice.text.includes("all 34 tools"));
});

t("reorderTool swaps neighbours", () => {
  const tools = L.parseTools(indexHtml);
  const r = L.reorderTool(indexHtml, tools[1].repoUrl, -1);
  const after = L.parseTools(r.html);
  assert.strictEqual(after[0].name, tools[1].name);
  assert.strictEqual(after[1].name, tools[0].name);
  assert.throws(() => L.reorderTool(indexHtml, tools[0].repoUrl, -1));
});

t("parseMembers real index", () => {
  const members = L.parseMembers(indexHtml);
  assert.deepStrictEqual(members.map((m) => m.name),
    ["DARK IBRAHIM", "KHALID BIN WALID", "BLACK ZER0",
     "HTTPS ORDINARYX"]);
  assert.ok(members[0].skills.length > 50);
  assert.ok(members[1].links.some((l) => l.url.includes("ShadowRootX9")));
});

t("member add + delete on real markup", () => {
  const added = L.addMember(indexHtml, {
    name: "NEW MEMBER", role: "Security Learner", photo: "new-member.jpg",
    skills: ["Python", "OSINT"],
    links: [{ label: "@newmember", url: "https://t.me/newmember" },
            { label: "GitHub", url: "https://github.com/newmember" }]
  });
  let members = L.parseMembers(added.html);
  assert.strictEqual(members.length, 5);
  assert.strictEqual(members[4].name, "NEW MEMBER");
  assert.deepStrictEqual(members[4].skills, ["Python", "OSINT"]);
  assert.ok(added.html.includes('src="new-member.jpg"'));
  assert.ok(added.html.includes("google-site-verification"));
  assert.ok(added.html.includes("61594039323174"));
  const removed = L.deleteMember(added.html, "NEW MEMBER");
  members = L.parseMembers(removed.html);
  assert.strictEqual(members.length, 4);
  assert.ok(!removed.html.includes("NEW MEMBER"));
});

t("member edit keeps raw skill groups when skills unchanged", () => {
  const khalid = L.parseMembers(indexHtml)[1];
  const r = L.updateMember(indexHtml, "KHALID BIN WALID", {
    name: "KHALID BIN WALID", role: "Developer",
    photo: khalid.photo, skills: khalid.skills, links: khalid.links
  });
  assert.ok(r.html.includes("Developer"));
  assert.strictEqual(L.parseMembers(r.html)[1].skills.length,
    khalid.skills.length);
  const re = L.reorderMember(indexHtml, "BLACK ZER0", -1);
  assert.strictEqual(L.parseMembers(re.html)[1].name, "BLACK ZER0");
});

t("FAQ add/edit/delete/reorder", () => {
  assert.strictEqual(L.parseFaqs(indexHtml).length, 8);
  const added = L.addFaq(indexHtml,
    { question: "New question?", answer: "New answer." });
  assert.strictEqual(L.parseFaqs(added.html).length, 9);
  const edited = L.updateFaq(added.html, 8,
    { question: "Edited?", answer: "Edited answer." });
  assert.strictEqual(L.parseFaqs(edited.html)[8].question, "Edited?");
  const removed = L.deleteFaq(edited.html, 8);
  assert.strictEqual(L.parseFaqs(removed.html).length, 8);
  const re = L.reorderFaq(indexHtml, 1, -1);
  assert.strictEqual(L.parseFaqs(re.html)[0].question,
    L.parseFaqs(indexHtml)[1].question);
  assert.ok(removed.html.includes("google-site-verification"));
});

t("about + connect cards + telegram", () => {
  assert.strictEqual(L.parseAbout(indexHtml).length, 3);
  const about = L.updateAbout(indexHtml, ["Hello <b>world</b>", "Second"]);
  assert.ok(about.html.includes("Hello &lt;b&gt;world&lt;/b&gt;"));
  const cards = L.parseConnectCards(indexHtml);
  assert.strictEqual(cards.length, 4);
  const added = L.addConnectCard(indexHtml,
    { label: "LinkedIn", sub: "Md Ibrahim",
      url: "https://www.linkedin.com/in/example" });
  assert.strictEqual(L.parseConnectCards(added.html).length, 5);
  const edited = L.updateConnectCard(added.html, 4,
    { label: "Email", sub: "mail", url: "mailto:a@b.com" });
  assert.strictEqual(L.parseConnectCards(edited.html)[4].label, "Email");
  const removed = L.deleteConnectCard(edited.html, 4);
  assert.strictEqual(L.parseConnectCards(removed.html).length, 4);
  assert.ok(removed.html.includes("61594039323174"));
  const tg = L.replaceMainTelegram(indexHtml, "https://t.me/NewHandle");
  assert.ok(tg.hits >= 4);
  assert.ok(tg.html.includes("https://t.me/DrakHex"));
});

t("file validation + accent + safe names", () => {
  assert.strictEqual(L.validateImageFile("a.jpg", 1000, "image/jpeg"), "");
  assert.ok(L.validateImageFile("a.gif", 1000, "image/gif"));
  assert.ok(L.validateImageFile("a.jpg", 3 * 1024 * 1024, "image/jpeg"));
  assert.strictEqual(L.validatePdfFile("a.pdf", 1000), "");
  assert.ok(L.validatePdfFile("a.exe", 1000));
  assert.strictEqual(L.safeFileName("My Guide!.PDF"), "my-guide.pdf");
  assert.strictEqual(L.validateAccent("#38bdf8"), "");
  assert.ok(L.validateAccent("red;evil"));
  assert.ok(!L.validateHttpsUrl("javascript:alert(1)").ok);
  assert.ok(L.validateHttpsUrl("mailto:a@b.com", true).ok);
});

t("site.json texts/design defaults", () => {
  assert.strictEqual(siteJson.design.accent, "#e8a33d");
  assert.strictEqual(siteJson.texts.projectsHeading, "All Projects");
  assert.ok(indexHtml.includes('id="projectsHeading"'));
  assert.ok(indexHtml.includes('id="footerMotto"'));
});

t("validateYouTubeUrl video forms only", () => {
  assert.strictEqual(L.validateYouTubeUrl("").url, "");
  assert.ok(L.validateYouTubeUrl(
    "https://www.youtube.com/watch?v=abcDEF123_-").ok);
  assert.ok(L.validateYouTubeUrl(
    "https://www.youtube.com/watch?v=abcDEF123_-&t=42s").ok);
  assert.ok(L.validateYouTubeUrl("https://youtu.be/abcDEF123_-").ok);
  assert.ok(L.validateYouTubeUrl(
    "https://www.youtube.com/shorts/abcDEF123_-").ok);
  assert.ok(!L.validateYouTubeUrl(
    "https://www.youtube.com/@VenomSoftwarePro").ok);
  assert.ok(!L.validateYouTubeUrl("http://youtu.be/abcDEF123_-").ok);
  assert.ok(!L.validateYouTubeUrl("https://evil.com/watch?v=abcDEF123").ok);
  assert.ok(!L.validateYouTubeUrl("javascript:alert(1)").ok);
  assert.ok(L.validateYouTubeUrl("https://example.com").error
    .includes("YouTube"));
  // channel links are fine for member/connect fields
  assert.ok(L.validateYouTubeLink(
    "https://www.youtube.com/@VenomSoftwarePro").ok);
  assert.ok(!L.validateYouTubeLink("https://example.com/@x").ok);
});

t("tool add with YouTube video + other owner + credit", () => {
  const r = L.insertTool(indexHtml, {
    name: "RONI-TOOL", version: "v1.0.0", category: "utilities",
    description: "A tool by Roni.", developer: "RONE HASEN",
    tags: ["CLI"], language: "Python", isNew: true,
    repoUrl: "https://github.com/some-owner/roni-tool",
    youtubeUrl: "https://youtu.be/abcDEF123_-",
    pdfPath: "", pdfDescription: ""
  });
  assert.strictEqual(L.parseToolCount(r.html), 36);
  assert.ok(r.html.includes(
    '<a class="project-link youtube-link" ' +
    'href="https://youtu.be/abcDEF123_-"'));
  assert.ok(r.html.includes("▶ YouTube</a>"));
  assert.ok(r.summary.some((s) => s.includes("YouTube")));
  const parsed = L.parseTools(r.html).find((x) => x.name === "RONI-TOOL");
  assert.strictEqual(parsed.youtubeUrl, "https://youtu.be/abcDEF123_-");
  assert.strictEqual(parsed.developer, "RONE HASEN");
  assert.ok(r.html.includes("google-site-verification"));
  assert.ok(r.html.includes("61594039323174"));
  assert.ok(r.html.includes("1530"));
  assert.ok(!r.html.includes("61594594448616"));
});

t("tool edit YouTube round-trip add/change/remove", () => {
  const iot = L.parseTools(indexHtml).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.strictEqual(iot.youtubeUrl, "");
  const base = {
    name: iot.name, version: iot.version, category: iot.category,
    description: iot.description, developer: iot.developer,
    tags: iot.tags, language: iot.language, repoUrl: iot.repoUrl,
    pdfPath: iot.pdfPath, pdfDescription: "Guide.", isNew: iot.isNew
  };
  const added = L.updateTool(indexHtml, iot.repoUrl, Object.assign({},
    base, { youtubeUrl:
      "https://www.youtube.com/watch?v=abcDEF123_-&t=5s" }));
  let parsed = L.parseTools(added.html).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.strictEqual(parsed.youtubeUrl,
    "https://www.youtube.com/watch?v=abcDEF123_-&t=5s");
  assert.strictEqual(L.parseToolCount(added.html), 35);
  const removed = L.updateTool(added.html, iot.repoUrl, Object.assign({},
    base, { youtubeUrl: "" }));
  parsed = L.parseTools(removed.html).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.strictEqual(parsed.youtubeUrl, "");
  assert.ok(!removed.html.includes("youtube-link"));
  assert.ok(removed.html.includes("google-site-verification"));
  assert.ok(removed.html.includes("61594039323174"));
});

t("no-YouTube card unchanged (no button)", () => {
  const card = L.buildToolCard({
    name: "PLAIN", version: "v1", category: "web",
    description: "Plain.", repoUrl: "https://github.com/o/plain",
    pdfPath: "", tags: [], language: "Python", isNew: false
  });
  assert.ok(!card.includes("youtube"));
  assert.ok(!indexHtml.includes("youtube-link"));
});

t("member YouTube link + connect YouTube card icon", () => {
  const added = L.addMember(indexHtml, {
    name: "RONE HASEN", role: "Software Developer", photo: "logo.jpg",
    skills: ["Software Development"],
    links: [{ label: "YouTube",
      url: "https://www.youtube.com/@VenomSoftwarePro" }]
  });
  const member = L.parseMembers(added.html).find(
    (m) => m.name === "RONE HASEN");
  assert.deepStrictEqual(member.links, [{ label: "YouTube",
    url: "https://www.youtube.com/@VenomSoftwarePro" }]);
  assert.ok(added.html.includes("61594039323174"));
  const cards = L.addConnectCard(indexHtml, {
    label: "YouTube", sub: "@VenomSoftwarePro",
    url: "https://www.youtube.com/@VenomSoftwarePro" });
  const parsed = L.parseConnectCards(cards.html);
  assert.strictEqual(parsed.length, 5);
  assert.strictEqual(parsed[4].label, "YouTube");
  assert.ok(parsed[4].raw.includes("9.75 15.02"), "play icon");
  const plain = L.buildConnectCard({ label: "Site", sub: "x",
    url: "https://example.com" });
  assert.ok(!plain.includes("9.75 15.02"));
});

t("promo codes: validate/upsert/duplicate/delete", () => {
  const promo = { code: " dark20 ", appliesTo: "both",
    discountType: "percent", discountValue: 20,
    description: "Community offer.", expiry: "2027-01-31",
    note: "", active: true };
  assert.strictEqual(L.validatePromo(promo), "");
  assert.ok(L.validatePromo(Object.assign({}, promo, { code: "x" })));
  assert.ok(L.validatePromo(Object.assign({}, promo,
    { discountValue: 150 })));
  assert.ok(L.validatePromo(Object.assign({}, promo,
    { discountValue: 0 })));
  assert.ok(L.validatePromo(Object.assign({}, promo,
    { appliesTo: "everything" })));
  const added = L.upsertPromo([], promo, null);
  assert.strictEqual(added.promo.code, "DARK20");
  assert.strictEqual(added.list.length, 1);
  assert.throws(() => L.upsertPromo(added.list,
    Object.assign({}, promo, { code: "DARK20" }), null), /আগেই আছে/);
  const edited = L.upsertPromo(added.list,
    Object.assign({}, promo, { code: "DARK25", discountValue: 25 }),
    "DARK20");
  assert.strictEqual(edited.list.length, 1);
  assert.strictEqual(edited.list[0].code, "DARK25");
  const bdt = L.upsertPromo(edited.list, { code: "TOOL500",
    appliesTo: "tool", discountType: "bdt", discountValue: 500,
    description: "", expiry: "", note: "", active: false }, null);
  assert.strictEqual(L.promoDiscountText(bdt.promo), "500 BDT off");
  const removed = L.deletePromo(bdt.list, "dark25");
  assert.deepStrictEqual(removed.list.map((p) => p.code), ["TOOL500"]);
  assert.throws(() => L.deletePromo(removed.list, "NOPE99"));
});

t("promo check: active/expired/inactive/wrong/case", () => {
  const list = [
    { code: "DARK20", appliesTo: "both", discountType: "percent",
      discountValue: 20, description: "Offer.", expiry: "2027-01-31",
      note: "", active: true },
    { code: "OLD10", appliesTo: "course", discountType: "percent",
      discountValue: 10, description: "", expiry: "2026-01-01",
      note: "", active: true },
    { code: "OFF15", appliesTo: "tool", discountType: "percent",
      discountValue: 15, description: "", expiry: "",
      note: "", active: false }
  ];
  const ok = L.checkPromo(list, " dark20 ", "2026-12-09");
  assert.ok(ok.ok);
  assert.strictEqual(ok.discount, "20% off");
  assert.strictEqual(ok.applies, "Course & Tools");
  assert.ok(ok.claimUrl.startsWith("https://t.me/Hunter_1B4H14?text="));
  assert.ok(decodeURIComponent(ok.claimUrl).includes("DARK20"));
  assert.strictEqual(L.checkPromo(list, "OLD10", "2026-12-09").reason,
    "expired");
  assert.ok(L.checkPromo(list, "OLD10", "2026-01-01").ok,
    "expiry day included");
  assert.strictEqual(L.checkPromo(list, "OFF15", "2026-12-09").reason,
    "inactive");
  assert.strictEqual(L.checkPromo(list, "WRONG1", "2026-12-09").reason,
    "wrong");
  assert.deepStrictEqual(
    L.activePromos(list, "2026-12-09").map((p) => p.code), ["DARK20"]);
});

t("promo launch state: empty default, section hidden", () => {
  assert.deepStrictEqual(siteJson.promoCodes, []);
  assert.ok(indexHtml.includes('id="promo"'));
  assert.ok(indexHtml.includes('id="promo" aria-label="Promo code" ' +
    'style="display:none"'));
  assert.ok(!indexHtml.includes("DARK20"), "no public code listing");
  assert.ok(scriptJs.includes("applyPromo(data.promoCodes)"));
  assert.ok(indexHtml.includes("google-site-verification"));
  assert.ok(indexHtml.includes("61594039323174"));
  assert.ok(indexHtml.includes("1530"));
  assert.strictEqual(L.parseToolCount(indexHtml), 35);
});

t("validateTelegramUrl / validateFacebookUrl forms", () => {
  assert.strictEqual(L.validateTelegramUrl("").url, "");
  assert.ok(L.validateTelegramUrl("https://t.me/RoneHasen").ok);
  assert.ok(L.validateTelegramUrl("https://t.me/+AbCdEf123_-").ok);
  assert.ok(L.validateTelegramUrl(
    "https://t.me/joinchat/AbCdEf123").ok);
  assert.ok(L.validateTelegramUrl("https://t.me/DarkSovereign1/42").ok);
  assert.ok(!L.validateTelegramUrl("http://t.me/RoneHasen").ok);
  assert.ok(!L.validateTelegramUrl("https://evil.com/RoneHasen").ok);
  assert.ok(!L.validateTelegramUrl("https://t.me/").ok);
  assert.ok(!L.validateTelegramUrl("javascript:alert(1)").ok);
  assert.ok(L.validateTelegramUrl("https://example.com").error
    .includes("Telegram"));
  assert.strictEqual(L.validateFacebookUrl("").url, "");
  assert.ok(L.validateFacebookUrl(
    "https://www.facebook.com/rone.hasen").ok);
  assert.ok(L.validateFacebookUrl(
    "https://www.facebook.com/profile.php?id=123456789").ok);
  assert.ok(L.validateFacebookUrl("https://m.facebook.com/rone").ok);
  assert.ok(!L.validateFacebookUrl("http://www.facebook.com/rone").ok);
  assert.ok(!L.validateFacebookUrl("https://evil.com/rone").ok);
  assert.ok(!L.validateFacebookUrl("https://www.facebook.com/").ok);
  assert.ok(L.validateFacebookUrl("https://example.com").error
    .includes("Facebook"));
});

t("tool add with Telegram + Facebook contact buttons", () => {
  const r = L.insertTool(indexHtml, {
    name: "RONI-TOOL-2", version: "v2.0.0", category: "utilities",
    description: "A tool by Roni.", developer: "RONE HASEN",
    tags: ["CLI"], language: "Python", isNew: true,
    repoUrl: "https://github.com/some-owner/roni-tool-2",
    youtubeUrl: "https://youtu.be/abcDEF123_-",
    telegramUrl: "https://t.me/RoneHasen",
    facebookUrl: "https://www.facebook.com/profile.php?id=123456789",
    pdfPath: "", pdfDescription: ""
  });
  assert.strictEqual(L.parseToolCount(r.html), 36);
  assert.ok(r.html.includes(
    '<a class="project-link telegram-link" ' +
    'href="https://t.me/RoneHasen"'));
  assert.ok(r.html.includes("✈ Telegram</a>"));
  assert.ok(r.html.includes(
    '<a class="project-link facebook-link" ' +
    'href="https://www.facebook.com/profile.php?id=123456789"'));
  assert.ok(r.html.includes(">Facebook</a>"));
  assert.ok(r.summary.some((s) => s.includes("Telegram")));
  assert.ok(r.summary.some((s) => s.includes("Facebook")));
  const parsed = L.parseTools(r.html).find(
    (x) => x.name === "RONI-TOOL-2");
  assert.strictEqual(parsed.telegramUrl, "https://t.me/RoneHasen");
  assert.strictEqual(parsed.facebookUrl,
    "https://www.facebook.com/profile.php?id=123456789");
  assert.strictEqual(parsed.developer, "RONE HASEN");
  assert.ok(r.html.includes("google-site-verification"));
  assert.ok(r.html.includes("61594039323174"));
  assert.ok(r.html.includes("1530"));
  assert.ok(!r.html.includes("61594594448616"));
});

t("tool edit Telegram/Facebook round-trip add/change/remove", () => {
  const iot = L.parseTools(indexHtml).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.strictEqual(iot.telegramUrl, "");
  assert.strictEqual(iot.facebookUrl, "");
  const base = {
    name: iot.name, version: iot.version, category: iot.category,
    description: iot.description, developer: iot.developer,
    tags: iot.tags, language: iot.language, repoUrl: iot.repoUrl,
    youtubeUrl: iot.youtubeUrl,
    pdfPath: iot.pdfPath, pdfDescription: "Guide.", isNew: iot.isNew
  };
  const added = L.updateTool(indexHtml, iot.repoUrl, Object.assign({},
    base, { telegramUrl: "https://t.me/+AbCdEf123",
      facebookUrl: "https://www.facebook.com/rone.hasen" }));
  let parsed = L.parseTools(added.html).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.strictEqual(parsed.telegramUrl, "https://t.me/+AbCdEf123");
  assert.strictEqual(parsed.facebookUrl,
    "https://www.facebook.com/rone.hasen");
  assert.strictEqual(L.parseToolCount(added.html), 35);
  const removed = L.updateTool(added.html, iot.repoUrl, Object.assign({},
    base, { telegramUrl: "", facebookUrl: "" }));
  parsed = L.parseTools(removed.html).find(
    (x) => x.name === "IoT-CAMERA-LEAK-FINDER");
  assert.strictEqual(parsed.telegramUrl, "");
  assert.strictEqual(parsed.facebookUrl, "");
  assert.ok(!removed.html.includes("telegram-link"));
  assert.ok(!removed.html.includes("facebook-link"));
  assert.ok(removed.html.includes("google-site-verification"));
  assert.ok(removed.html.includes("61594039323174"));
  assert.ok(removed.html.includes("1530"));
});

t("no-contact-link card unchanged (no buttons)", () => {
  const card = L.buildToolCard({
    name: "PLAIN2", version: "v1", category: "web",
    description: "Plain.", repoUrl: "https://github.com/o/plain2",
    pdfPath: "", tags: [], language: "Python", isNew: false
  });
  assert.ok(!card.includes("telegram-link"));
  assert.ok(!card.includes("facebook-link"));
  assert.ok(!indexHtml.includes("telegram-link"));
  assert.ok(!indexHtml.includes("facebook-link"));
  assert.strictEqual(L.parseToolCount(indexHtml), 35);
});

t("tool and PDF ratings are separate pools with visible counts", () => {
  assert.ok(scriptJs.includes('info.slug + "-pdf"'));
  assert.ok(scriptJs.includes('showPopup(info.slug + "-pdf"'));
  assert.ok(!scriptJs.includes("share the same rating pool"));
  assert.ok(scriptJs.includes("star-count"));
  assert.ok(scriptJs.includes("No ratings yet"));
  assert.ok(scriptJs.includes('"rating-global-" + value'));
  assert.ok(indexHtml.includes("script.js?v=20261212-4"));
  assert.ok(indexHtml.includes("style.css?v=20261212-4"));
});

t("category: Other Tools + custom category name", () => {
  assert.strictEqual(L.CATEGORIES.other, "Other Tools");
  assert.deepStrictEqual(L.normalizeCategory({ category: "other" }),
    { category: "other", categoryLabel: "Other Tools" });
  assert.deepStrictEqual(
    L.normalizeCategory({ category: "other",
      customCategory: "Paid Tools" }),
    { category: "paid-tools", categoryLabel: "Paid Tools" });
  // a typed standard name maps back to the standard category
  assert.deepStrictEqual(
    L.normalizeCategory({ customCategory: "other tools" }),
    { category: "other", categoryLabel: "Other Tools" });
  const card = L.buildToolCard({
    name: "PAID-ONE", version: "v1", category: "other",
    customCategory: "Paid Tools", description: "Paid.",
    repoUrl: "https://github.com/o/paid-one",
    pdfPath: "", tags: [], language: "Python", isNew: false
  });
  assert.ok(card.includes('data-category="paid-tools"'));
  assert.ok(card.includes('data-category-label="Paid Tools"'));
  const parsed = L.parseTools(indexHtml.replace(
    '<div class="wip-strip">', card + '\n        <div class="wip-strip">'))
    .find((x) => x.name === "PAID-ONE");
  assert.strictEqual(parsed.category, "paid-tools");
  assert.strictEqual(parsed.categoryLabel, "Paid Tools");
  assert.ok(indexHtml.includes('data-filter="other"'));
  assert.ok(indexHtml.includes(">Other Tools</button>"));
  assert.ok(scriptJs.includes('other: "Other Tools"'));
  assert.ok(scriptJs.includes("data-category-label"));
});

t("notice card: clean/validate/telegram username", () => {
  assert.strictEqual(
    L.normalizeTelegramUsername("@Hunter_1B4H14").username,
    "Hunter_1B4H14");
  assert.strictEqual(
    L.normalizeTelegramUsername("https://t.me/Hunter_1B4H14").url,
    "https://t.me/Hunter_1B4H14");
  assert.strictEqual(L.normalizeTelegramUsername("Hunter_1B4H14").ok, true);
  assert.ok(!L.normalizeTelegramUsername("bad name!").ok);
  assert.ok(!L.normalizeTelegramUsername("@ab").ok);
  const isf = L.cleanNoticeCard({
    enabled: true, toolChoice: "ISF — Paid Version",
    telegramUsername: "@Hunter_1B4H14", image: "notice-card.jpg"
  });
  assert.strictEqual(isf.name, "ISF — Paid Version");
  assert.strictEqual(isf.contactLabel, "Contact on Telegram");
  assert.strictEqual(L.validateNoticeCard(isf), "");
  const other = L.cleanNoticeCard({
    enabled: true, toolChoice: "Other Tools",
    customName: "MY PAID TOOL", telegramUsername: "Hunter_1B4H14"
  });
  assert.strictEqual(other.name, "MY PAID TOOL");
  assert.strictEqual(L.validateNoticeCard(other), "");
  assert.ok(L.validateNoticeCard({ enabled: true,
    toolChoice: "Other Tools", telegramUsername: "Hunter_1B4H14" }));
  assert.ok(L.validateNoticeCard({ enabled: true,
    toolChoice: "ISF — Paid Version", telegramUsername: "" }));
  assert.ok(L.validateNoticeCard({ enabled: true,
    toolChoice: "ISF — Paid Version",
    telegramUsername: "Hunter_1B4H14", image: "evil.php" }));
  // launch state: card off, hidden on the site, nothing shown yet
  assert.strictEqual(siteJson.noticeCard.enabled, false);
  assert.strictEqual(L.validateNoticeCard(siteJson.noticeCard), "");
  assert.ok(indexHtml.includes('id="noticeCards"'));
  assert.ok(scriptJs.includes("applyNoticeCards(data)"));
  const adminHtml = fs.readFileSync(
    path.join(__dirname, "index.html"), "utf8");
  assert.ok(adminHtml.includes('id="noticeCardImageFile"'));
  assert.ok(adminHtml.includes('id="noticeCardTelegram"'));
  assert.ok(adminHtml.includes('value="other">Other Tools'));
  assert.ok(adminHtml.includes('id="toolCustomCategory"'));
  // card sits under the notice banner, before the mentor section
  assert.ok(indexHtml.indexOf('id="noticeBanner"') <
    indexHtml.indexOf('id="noticeCards"'));
  assert.ok(indexHtml.indexOf('id="noticeCards"') <
    indexHtml.indexOf('id="mentor"'));
});

t("language optional: blank means no language badge", () => {
  const card = L.buildToolCard({
    name: "NO-LANG", version: "v1", category: "other",
    description: "No language.", language: "",
    repoUrl: "https://github.com/o/no-lang",
    pdfPath: "", tags: [], isNew: false
  });
  assert.ok(!card.includes('class="lang"'));
  assert.ok(!card.includes("Python"));
  const parsed = L.parseTools(indexHtml.replace(
    '<div class="wip-strip">', card + '\n        <div class="wip-strip">'))
    .find((x) => x.name === "NO-LANG");
  assert.strictEqual(parsed.language, "");
  const withLang = L.buildToolCard({
    name: "WITH-LANG", version: "v1", category: "web",
    description: "Has language.", language: "Rust",
    repoUrl: "https://github.com/o/with-lang",
    pdfPath: "", tags: [], isNew: false
  });
  assert.ok(withLang.includes('class="lang"'));
  assert.ok(withLang.includes("Rust"));
});

t("paid tool: picture + details toggle + no GitHub repo", () => {
  const tool = {
    name: "ISF PREMIUM", version: "v1.0.0", category: "other",
    customCategory: "Paid Tools",
    description: "Premium edition.",
    details: "60+ tools\nPriority support\n\nPrivate group",
    image: "tools/isf-premium.jpg",
    repoUrl: "", telegramUrl: "https://t.me/Hunter_1B4H14",
    pdfPath: "", tags: ["Paid"], language: "", isNew: true
  };
  const card = L.buildToolCard(tool);
  assert.ok(card.includes(
    '<img class="project-thumb" src="tools/isf-premium.jpg"'));
  assert.ok(card.includes('class="btn btn-ghost btn-small details-toggle"'));
  assert.ok(card.includes('data-target="details-isf-premium"'));
  assert.ok(card.includes("<li>60+ tools</li>"));
  assert.ok(card.includes("<li>Private group</li>"));
  assert.ok(!card.includes("GitHub →"), "no GitHub button for paid tool");
  assert.ok(card.includes("telegram-link"));
  const added = L.insertTool(indexHtml, tool);
  assert.strictEqual(L.parseToolCount(added.html), 36);
  const parsed = L.parseTools(added.html)
    .find((x) => x.name === "ISF PREMIUM");
  assert.strictEqual(parsed.image, "tools/isf-premium.jpg");
  assert.deepStrictEqual(parsed.details,
    ["60+ tools", "Priority support", "Private group"]);
  assert.strictEqual(parsed.repoUrl, "");
  assert.strictEqual(parsed.categoryLabel, "Paid Tools");
  // edit + delete + reorder find it by name (no repo)
  const edited = L.updateTool(added.html, "",
    Object.assign({}, tool, { version: "v1.1.0",
      details: ["New point"] }), "ISF PREMIUM");
  const reparsed = L.parseTools(edited.html)
    .find((x) => x.name === "ISF PREMIUM");
  assert.strictEqual(reparsed.version, "v1.1.0");
  assert.deepStrictEqual(reparsed.details, ["New point"]);
  assert.strictEqual(reparsed.image, "tools/isf-premium.jpg");
  const removed = L.deleteTool(edited.html, "", "ISF PREMIUM");
  assert.strictEqual(L.parseToolCount(removed.html), 35);
  assert.throws(() => L.insertTool(added.html, tool), /আগেই/);
  // website side: toggle script + styles + admin fields
  assert.ok(scriptJs.includes('querySelectorAll(".details-toggle")'));
  const styleCss = fs.readFileSync(
    path.join(__dirname, "..", "style.css"), "utf8");
  assert.ok(styleCss.includes(".project-thumb"));
  assert.ok(styleCss.includes(".project-details.is-hidden"));
  const adminHtml = fs.readFileSync(
    path.join(__dirname, "index.html"), "utf8");
  assert.ok(adminHtml.includes('id="toolImageFile"'));
  assert.ok(adminHtml.includes('id="toolDetails"'));
});

t("big pictures: 15MB accepted for card/tool, compressed in panel", () => {
  assert.strictEqual(
    L.validateImageFile("pic.jpg", 8 * 1024 * 1024, "image/jpeg", 15), "");
  assert.ok(L.validateImageFile(
    "pic.jpg", 20 * 1024 * 1024, "image/jpeg", 15));
  assert.ok(L.validateImageFile("pic.jpg", 3 * 1024 * 1024, "image/jpeg"));
  const adminJs = fs.readFileSync(
    path.join(__dirname, "admin.js"), "utf8");
  assert.ok(adminJs.includes("fileToImageData"));
  assert.ok(adminJs.includes('toDataURL("image/jpeg", 0.85)'));
});

t("notice cards: more than one tool card under the notice", () => {
  const adminJs = fs.readFileSync(
    path.join(__dirname, "admin.js"), "utf8");
  assert.ok(indexHtml.includes('id="noticeCards"'));
  assert.ok(scriptJs.includes("applyNoticeCards(data)"));
  assert.ok(scriptJs.includes("data.noticeCards"));
  const adminHtml = fs.readFileSync(
    path.join(__dirname, "index.html"), "utf8");
  assert.ok(adminHtml.includes('id="noticeCardList"'));
  assert.ok(adminHtml.includes('id="noticeCardNewBtn"'));
  assert.ok(adminJs.includes("data.noticeCards = list"));
  assert.ok(adminJs.includes("list.push(card)"));
  assert.ok(adminJs.includes("data-nc-edit"));
  assert.ok(adminJs.includes("data-nc-del"));
});

console.log("\n" + passed + " tests passed");

