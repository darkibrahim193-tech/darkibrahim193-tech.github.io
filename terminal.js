/* ============================================================
   DARK IBRAHIM — Browser Terminal (terminal.js)
   A real terminal in the browser: commands run as real Python
   (Pyodide / WebAssembly) using the tools' own logic
   (terminal.py — ported from the GitHub tools, stdlib only).
   No downloads, no server, nothing leaves your browser.
   Network scanners cannot run from a browser — those commands
   say so honestly instead of faking a scan.
   ============================================================ */
(function () {
  "use strict";

  var PYODIDE_VERSION = "0.26.4";
  var PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v" + PYODIDE_VERSION + "/full/";

  var outEl = document.getElementById("termOut");
  var inputEl = document.getElementById("termInput");
  var statusEl = document.getElementById("termStatus");
  var termEl = document.getElementById("browserTerm");

  var pyodide = null;
  var pyReady = false;
  var pyFuncs = {};
  var history = [];
  var histIdx = -1;
  var pasteMode = null; /* null | {cmd: 'phish'|'cookie', lines: []} */

  var COMMANDS = ["help", "list", "b64", "jwt", "hash", "hash-id", "phish",
    "cookie", "passgen", "clear", "about", "version", "exit",
    "port-scan", "subdomain", "dns", "cors", "headers"];

  /* Built-in samples (same samples the GitHub tools ship with). */
  var SAMPLE_PHISH = [
    'From: "PayPal Security" <support@paypa1-secure.com>',
    'Reply-To: "PayPal Support" <helpdesk@attacker-mail.net>',
    'Return-Path: <bounce@attacker-mail.net>',
    'To: victim@example.com',
    'Subject: URGENT: Verify your account now - action required',
    'Date: Tue, 02 Dec 2026 12:00:00 +0000',
    'Message-ID: <xyz999@attacker-mail.net>',
    'Authentication-Results: mx.example.com; spf=fail smtp.mailfrom=paypa1-secure.com; dkim=fail header.d=paypa1-secure.com; dmarc=fail header.from=paypa1-secure.com',
    'Received: from attacker-mail.net (attacker-mail.net [203.0.113.77]) by mx.example.com with ESMTPS',
    'X-Mailer: CheapMailer 1.0'
  ].join("\n");

  var SAMPLE_GOOD = [
    'From: "GitHub" <noreply@github.com>',
    'Reply-To: "GitHub" <noreply@github.com>',
    'Return-Path: <noreply@github.com>',
    'To: user@example.com',
    'Subject: [GitHub] Your security alert',
    'Date: Mon, 01 Dec 2026 10:00:00 +0000',
    'Message-ID: <abc123@mail.github.com>',
    'Authentication-Results: mx.example.com; spf=pass smtp.mailfrom=github.com; dkim=pass header.d=github.com; dmarc=pass header.from=github.com',
    'Received: from mail.github.com (mail.github.com [192.0.2.10]) by mx.example.com with ESMTPS',
    'Received: from out-1.github.com (out-1.github.com [192.0.2.11]) by mail.github.com with ESMTPS',
    'X-Mailer: GitHub Mailer'
  ].join("\n");

  var SAMPLE_COOKIES = [
    "sessionid=abc123; Path=/; HttpOnly",
    "prefs=dark; Secure; HttpOnly; SameSite=Strict; Max-Age=86400"
  ].join("\n");

  var NETWORK_TOOLS = {
    "port-scan": { name: "DARK NETWORK SCANNER", repo: "https://github.com/darkibrahim193-tech/dark_network_scanner" },
    "subdomain": { name: "Subdomain Enumerator", repo: "https://github.com/darkibrahim193-tech/dark-subdomain-enumerator" },
    "dns": { name: "DARK DNS SECURITY CHECKER", repo: "https://github.com/darkibrahim193-tech/dark-dns-security-checker" },
    "cors": { name: "DARK CORS INSPECTOR", repo: "https://github.com/darkibrahim193-tech/dark-cors-inspector" },
    "headers": { name: "HTTP HEADERS SCANNER", repo: "https://github.com/darkibrahim193-tech/dark-http-headers-scanner" }
  };

  /* ASCII banners (pyfiglet slant — same style as the CLI tools). */
  var BANNERS = {
    "b64": "    ____  _____ __ __\n   / __ )/ ___// // /\n  / __  / __ \\/ // /_\n / /_/ / /_/ /__  __/\n/_____/\\____/  /_/   \n                     ",
    "jwt": "       ___       ________\n      / / |     / /_  __/\n __  / /| | /| / / / /   \n/ /_/ / | |/ |/ / / /    \n\\____/  |__/|__/ /_/     \n                         ",
    "hash": "    __  _____   _____ __  __\n   / / / /   | / ___// / / /\n  / /_/ / /| | \\__ \\/ /_/ / \n / __  / ___ |___/ / __  /  \n/_/ /_/_/  |_/____/_/ /_/   \n                            ",
    "phish": "    ____  __  ___________ __  __\n   / __ \\/ / / /  _/ ___// / / /\n  / /_/ / /_/ // / \\__ \\/ /_/ / \n / ____/ __  // / ___/ / __  /  \n/_/   /_/ /_/___//____/_/ /_/   \n                                ",
    "cookie": "   __________  ____  __ __ __________\n  / ____/ __ \\/ __ \\/ //_//  _/ ____/\n / /   / / / / / / ,<   / // __/   \n/ /___/ /_/ / /_/ / /| |_/ // /___   \n\\____/\\____/\\____/_/ |_/___/_____/   \n                                     ",
    "passgen": "    ____  ___   __________\n   / __ \\/   | / ___/ ___/\n  / /_/ / /| | \\__ \\\\__ \\ \n / ____/ ___ |___/ /__/ / \n/_/   /_/  |_/____/____/  \n                          ",
    "port-scan": "   _____ _________    _   __\n  / ___// ____/   |  / | / /\n  \\__ \\/ /   / /| | /  |/ / \n ___/ / /___/ ___ |/ /|  /  \n/____/\\____/_/  |_/_/ |_/   \n                            ",
    "subdomain": "   _____ __  ______ \n  / ___// / / / / __ )\n  \\__ \\/ / / / / __  |\n ___/ / /_/ / /_/ /  \n/____/\\____/_____/  \n                    ",
    "dns": "    ____  _   _______\n   / __ \\/ | / / ___/\n  / / / /  |/ /\\__ \\ \n / /_/ / /|  /___/ / \n/_____/_/ |_//____/  \n                     ",
    "cors": "   __________  ____  _____\n  / ____/ __ \\/ __ \\/ ___/\n / /   / / / / /_/ /\\__ \\ \n/ /___/ /_/ / _, _/___/ / \n\\____/\\____/_/ |_|/____/  \n                          ",
    "headers": "    __  __________________ \n   / / / /_  __/_  __/ __ \\\n  / /_/ / / /   / / / /_/ /\n / __  / / /   / / / ____/ \n/_/ /_/ /_/   /_/ /_/      \n                           ",
  };

  var BANNER_TITLES = {
    "b64": "Base64 Toolkit v4.0.4",
    "jwt": "DARK-JWT-INSPECTOR v4.0.4",
    "hash": "ISF — Hash Tools v8.0.0",
    "phish": "Phishing Email Header Analyzer v2.0.2",
    "cookie": "Cookie Flags Analyzer v4.0.4",
    "passgen": "ISF — Password Generator v8.0.0",
    "port-scan": "DARK NETWORK SCANNER v4.0.4",
    "subdomain": "Subdomain Enumerator v4.0.4",
    "dns": "DARK DNS SECURITY CHECKER v4.0.4",
    "cors": "DARK CORS INSPECTOR v4.0.4",
    "headers": "HTTP HEADERS SCANNER v4.0.4",
  };

  /* Show the tool banner, like the CLI tools do on every run. */
  function printToolBanner(cmd) {
    var art = BANNERS[cmd];
    if (!art) return;
    print(art, "t-hl");
    if (BANNER_TITLES[cmd]) print("  " + BANNER_TITLES[cmd], "t-dim");
    print("");
  }

  /* ---------------- output helpers ---------------- */

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function print(text, cls, isHtml) {
    var div = document.createElement("div");
    div.className = "t-line" + (cls ? " " + cls : "");
    if (isHtml) {
      div.innerHTML = text;
    } else {
      div.textContent = text;
    }
    outEl.appendChild(div);
    outEl.scrollTop = outEl.scrollHeight;
  }

  function printCmd(text) {
    var div = document.createElement("div");
    div.className = "t-line t-cmd";
    div.innerHTML = '<span class="t-prompt">dark_ibrahim@web:~$</span> ' + esc(text);
    outEl.appendChild(div);
    outEl.scrollTop = outEl.scrollHeight;
  }

  function printPasteCmd(text) {
    var div = document.createElement("div");
    div.className = "t-line t-cmd";
    div.innerHTML = '<span class="t-prompt">paste ›</span> ' + esc(text);
    outEl.appendChild(div);
    outEl.scrollTop = outEl.scrollHeight;
  }

  function setStatus(text, cls) {
    statusEl.textContent = text;
    statusEl.className = "term-status " + (cls || "");
  }

  function setPrompt() {
    var p = document.querySelector(".input-prompt");
    if (p) p.textContent = pasteMode ? "paste ›" : "dark_ibrahim@web:~$";
  }

  /* ---------------- Python bridge ---------------- */

  function callPy(name, arg) {
    try {
      var fn = pyFuncs[name];
      if (!fn) return { ok: false, error: "Python engine not ready." };
      return JSON.parse(fn(arg === undefined ? "" : arg));
    } catch (e) {
      return { ok: false, error: "Python error: " + e.message };
    }
  }

  function loadPyodideScript() {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = PYODIDE_URL + "pyodide.js";
      s.onload = resolve;
      s.onerror = function () { reject(new Error("Could not load Pyodide from CDN.")); };
      document.head.appendChild(s);
    });
  }

  async function initPython() {
    setStatus("Loading Python engine… (প্রথমবার কয়েক সেকেন্ড লাগতে পারে / first load takes a few seconds)", "loading");
    try {
      await loadPyodideScript();
      pyodide = await window.loadPyodide({ indexURL: PYODIDE_URL });
      setStatus("Loading DARK IBRAHIM tools… (টুল লোড হচ্ছে…)", "loading");
      var resp = await fetch("terminal.py");
      if (!resp.ok) throw new Error("Could not load terminal.py (" + resp.status + ").");
      var code = await resp.text();
      pyodide.runPython(code);
      ["cmd_b64_encode", "cmd_b64_decode", "cmd_jwt", "cmd_hash", "cmd_hash_id",
       "cmd_phish", "cmd_cookie", "cmd_passgen"].forEach(function (name) {
        pyFuncs[name] = pyodide.globals.get(name);
      });
      pyReady = true;
      inputEl.disabled = false;
      setStatus("Ready — Python 3.12 in your browser · type help · সাহায্যের জন্য help লিখুন", "ready");
      printBanner();
      inputEl.focus();
    } catch (e) {
      setStatus("Python engine failed to load — check your internet and reload. (ইন্টারনেট চেক করে পেজ রিলোড করুন)", "error");
      print("ERROR: " + e.message, "t-err");
      print("The terminal needs internet once to load Python (Pyodide). After that, every tool runs fully offline in your browser.", "t-dim");
    }
  }

  function printBanner() {
    print("==================================================", "t-dim");
    print("  DARK IBRAHIM — BROWSER TERMINAL", "t-hl");
    print("  Run real security tools in your browser.", "t-dim");
    print("  ব্রাউজারেই আসল টুল চালান — কোনো ডাউনলোড লাগবে না।", "t-dim");
    print("  100% offline after load · nothing leaves your machine", "t-dim");
    print("==================================================", "t-dim");
    print("Type help — সব কমান্ড দেখতে help লিখুন", "t-dim");
    print("");
  }

  /* ---------------- result renderers ---------------- */

  function renderPhish(r) {
    if (!r.ok) { print("Error: " + r.error, "t-err"); return; }
    var colour = r.score >= 80 ? "t-ok" : r.score >= 60 ? "t-warn" : "t-err";
    print("— PHISHING EMAIL HEADER — RESULT —", "t-hl");
    print("From:    " + (r.from || "—"));
    print("Subject: " + (r.subject || "—"));
    print("Score:   " + r.score + "/100   Grade: " + r.grade, colour);
    print("Verdict: " + r.verdict, colour);
    print("SPF: " + r.auth.spf + "   DKIM: " + r.auth.dkim + "   DMARC: " + r.auth.dmarc);
    print("Received hops: " + r.received_hops);
    print("");
    print("Findings / ফলাফল:", "t-hl");
    r.findings.forEach(function (f) {
      var cls = f.severity === "OK" ? "t-ok" : f.severity === "LOW" ? "t-dim"
        : f.severity === "MEDIUM" ? "t-warn" : "t-err";
      print("[" + f.severity + "] " + f.message, cls);
      if (f.advice) print("    -> " + f.advice, "t-dim");
    });
    print("");
    print("Only analyse mail you received or are authorised to test.", "t-dim");
  }

  function renderCookie(r) {
    if (!r.ok) { print("Error: " + r.error, "t-err"); return; }
    var colour = r.verdict === "SECURE" ? "t-ok" : r.verdict === "NEEDS HARDENING" ? "t-warn" : "t-err";
    print("— COOKIE FLAGS — RESULT —", "t-hl");
    print("Cookies: " + r.cookie_count + "   Score: " + r.overall_score + "/100   Grade: " + r.grade, colour);
    print("Verdict: " + r.verdict + "   Worst: " + r.worst_severity, colour);
    print("");
    r.cookies.forEach(function (c, i) {
      print((i + 1) + ". " + c.name + " — " + c.score + "/100", "t-hl");
      print("   Secure: " + (c.secure ? "Yes" : "No") +
        "   HttpOnly: " + (c.httponly ? "Yes" : "No") +
        "   SameSite: " + c.samesite);
      print("   Domain: " + c.domain + "   Path: " + c.path +
        "   Lifetime: " + (c.expired ? "expired" : c.persistent ? c.lifetime_days + "d" : "session"));
      c.findings.forEach(function (f) {
        var cls = f.severity === "INFO" ? "t-ok" : f.severity === "LOW" ? "t-dim"
          : f.severity === "MEDIUM" ? "t-warn" : "t-err";
        print("   [" + f.severity + "] " + f.message, cls);
      });
    });
    print("");
    print("Fix: add Secure + HttpOnly to every cookie, set SameSite=Lax (or Strict).", "t-dim");
  }

  function renderJwt(r) {
    if (!r.ok) { print("Error: " + r.error, "t-err"); return; }
    print("— JWT — DECODED (signature NOT verified) —", "t-hl");
    print("Header:", "t-hl");
    print(JSON.stringify(r.header, null, 2));
    print("Payload:", "t-hl");
    print(JSON.stringify(r.payload, null, 2));
    print("Signature present: " + (r.signature_present ? "yes" : "NO — unsigned token"));
    r.warnings.forEach(function (w) { print("! " + w, "t-warn"); });
    print("Decoding only — never trust a token until its signature is verified.", "t-dim");
  }

  /* ---------------- help / list / about ---------------- */

  function printHelp() {
    print("COMMANDS / কমান্ডসমূহ — type a command and press Enter", "t-hl");
    print("");
    print("  help              Show this list / এই তালিকা দেখুন", "t-dim");
    print("  list              Tools you can run here / এখানে যা যা চলবে", "t-dim");
    print("  b64 encode <text> Encode text to Base64 (আসল Base64)", "t-dim");
    print("  b64 decode <text> Decode Base64 back to text", "t-dim");
    print("  jwt <token>       Decode a JWT — header + payload", "t-dim");
    print("                    (signature যাচাই করা হয় না — শুধু decode)", "t-dim");
    print("  hash <text>       MD5 + SHA1 + SHA256 of text (আসল হিসাব)", "t-dim");
    print("  hash-id <hash>    Identify a hash type (MD5? SHA-256? bcrypt?)", "t-dim");
    print("  phish             Paste email headers → phishing score 0–100", "t-dim");
    print("  phish sample      Try the built-in phishing sample", "t-dim");
    print("  phish good        Try the built-in legitimate sample", "t-dim");
    print("  cookie            Paste Set-Cookie header(s) → flag score", "t-dim");
    print("  cookie sample     Try the built-in cookie sample", "t-dim");
    print("  passgen [length]  Strong random password (default 16)", "t-dim");
    print("  clear             Clear the screen / স্ক্রিন পরিষ্কার করুন", "t-dim");
    print("  about             About this terminal / এই টার্মিনাল সম্পর্কে", "t-dim");
    print("  exit              Back to the homepage / হোমপেজে ফিরুন", "t-dim");
    print("");
    print("Network scanners (port-scan, subdomain, dns, cors, headers) cannot", "t-dim");
    print("run from a browser — they need the full tool on Kali / Termux.", "t-dim");
    print("Type one of them to see its GitHub link.", "t-dim");
  }

  function printList() {
    print("RUNS HERE IN YOUR BROWSER — আসল কাজ, ডাউনলোড ছাড়া:", "t-hl");
    print("  b64      Base64 Toolkit — encode / decode", "t-ok");
    print("  jwt      DARK-JWT-INSPECTOR — decode tokens", "t-ok");
    print("  hash     ISF — MD5 / SHA1 / SHA256 + hash-id", "t-ok");
    print("  phish    Phishing Email Header Analyzer v2.0.2 — score 0–100", "t-ok");
    print("  cookie   Cookie Flags Analyzer v4.0.4 — flag score 0–100", "t-ok");
    print("  passgen  ISF — strong random password", "t-ok");
    print("");
    print("NEEDS THE FULL TOOL (server version coming) — সার্ভার সংস্করণে আসবে:", "t-warn");
    Object.keys(NETWORK_TOOLS).forEach(function (k) {
      print("  " + k + "  " + NETWORK_TOOLS[k].name + "  [SERVER]", "t-dim");
    });
    print("");
    print("Tip: type a network command (e.g. port-scan) for its GitHub link.", "t-dim");
  }

  function printAbout() {
    print("— ABOUT —", "t-hl");
    print("DARK IBRAHIM Browser Terminal — run real security tools");
    print("in your browser. No app, no download, no server.");
    print("ব্রাউজারেই আসল টুল — কোনো অ্যাপ ডাউনলোড লাগবে না।");
    print("");
    print("Engine: Python 3.12 via Pyodide (WebAssembly).");
    print("Logic: the tools' own code from GitHub — Base64 Toolkit,");
    print("DARK-JWT-INSPECTOR, ISF, Phishing Email Header Analyzer");
    print("v2.0.2 and Cookie Flags Analyzer v4.0.4.");
    print("Your input never leaves your machine — 100% offline after load.");
    print("GitHub: https://github.com/darkibrahim193-tech");
    print("Telegram: https://t.me/Hunter_1B4H14");
    print("WE DEFEND, NOT DESTROY");
  }

  function printNetworkBlocked(cmd) {
    var t = NETWORK_TOOLS[cmd];
    print("— " + t.name + " —", "t-hl");
    print("Live scanning is NOT possible from a browser.", "t-warn");
    print("ব্রাউজার থেকে লাইভ স্ক্যান করা যায় না — ব্রাউজার নেটওয়ার্ক", "t-warn");
    print("স্ক্যান করতে দেয় না। ভুয়া রেজাল্ট দেখানো হবে না।", "t-warn");
    print("");
    print("Run the real tool on Kali Linux / Termux instead:", "t-dim");
    print('GitHub: <a href="' + t.repo + '" target="_blank" rel="noopener">' + t.repo + '</a>', "t-dim", true);
    print("", "t-dim");
    print("This tool is coming to the server version of this terminal.", "t-dim");
    print("এই টুলটি সার্ভার সংস্করণে আসবে।", "t-dim");
  }

  /* ---------------- command dispatch ---------------- */

  function startPaste(cmd) {
    pasteMode = { cmd: cmd, lines: [] };
    setPrompt();
    if (cmd === "phish") {
      print("Paste the email headers now (একাধিক লাইন পেস্ট করুন),", "t-hl");
      print("then type END on a line by itself. Type CANCEL to stop.", "t-dim");
      print("শুধু হেডার পেস্ট করুন — মেইলের বডি/লিংক বিশ্লেষণ করা হয় না।", "t-dim");
    } else {
      print("Paste Set-Cookie header(s) now — one per line,", "t-hl");
      print("then type END on a line by itself. Type CANCEL to stop.", "t-dim");
      print("উদাহরণ: sessionid=abc123; Path=/; HttpOnly", "t-dim");
    }
  }

  function finishPaste() {
    var cmd = pasteMode.cmd;
    var text = pasteMode.lines.join("\n");
    pasteMode = null;
    setPrompt();
    if (!text.trim()) {
      print("Nothing pasted — cancelled. (কিছু পেস্ট করা হয়নি)", "t-warn");
      return;
    }
    if (cmd === "phish") renderPhish(callPy("cmd_phish", text));
    else renderCookie(callPy("cmd_cookie", text));
  }

  function runCommand(raw) {
    var line = raw.trim();
    if (!line) return;
    if (pasteMode) {
      printPasteCmd(raw);
      if (line === "END") { finishPaste(); return; }
      if (line.toUpperCase() === "CANCEL") {
        pasteMode = null; setPrompt();
        print("Cancelled. (বাতিল করা হয়েছে)", "t-warn");
        return;
      }
      pasteMode.lines.push(raw);
      return;
    }
    printCmd(raw);
    history.push(raw);
    histIdx = history.length;

    var parts = line.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var rest = line.slice(parts[0].length).trim();

    if (!pyReady && ["help", "list", "about", "clear", "exit", "version"].indexOf(cmd) === -1
        && !NETWORK_TOOLS[cmd]) {
      print("Python engine is still loading — please wait a few seconds.", "t-warn");
      print("পাইথন ইঞ্জিন লোড হচ্ছে — কয়েক সেকেন্ড অপেক্ষা করুন।", "t-warn");
      return;
    }

    /* Show the tool banner on every tool run, like the CLI tools do. */
    if (cmd === "hash-id") printToolBanner("hash");
    else printToolBanner(cmd);

    switch (cmd) {
      case "help":
        printHelp();
        break;
      case "list":
        printList();
        break;
      case "about":
        printAbout();
        break;
      case "version":
        print("DARK IBRAHIM Browser Terminal — Pyodide Python 3.12");
        print("Tools: Base64 Toolkit v4.0.4 · DARK-JWT-INSPECTOR v4.0.4 · ISF v8.0.0 ·");
        print("Phishing Email Header Analyzer v2.0.2 · Cookie Flags Analyzer v4.0.4");
        break;
      case "clear":
        outEl.innerHTML = "";
        break;
      case "exit":
        print("Stay safe. — DARK IBRAHIM (হোমপেজে ফিরছি…)", "t-hl");
        setTimeout(function () { window.location.href = "index.html"; }, 900);
        break;
      case "b64": {
        var sub = (parts[1] || "").toLowerCase();
        var text = line.split(/\s+/).slice(2).join(" ");
        if (sub === "encode" && text) {
          var e = callPy("cmd_b64_encode", text);
          if (e.ok) { print("Text:   " + e.text); print("Base64: " + e.base64, "t-ok"); }
          else print("Error: " + e.error, "t-err");
        } else if (sub === "decode" && text) {
          var d = callPy("cmd_b64_decode", text);
          if (d.ok) { print("Base64: " + d.base64); print("Text:   " + d.text, "t-ok"); }
          else print("Error: " + d.error, "t-err");
        } else {
          print("Usage: b64 encode <text>  /  b64 decode <text>", "t-warn");
          print("ব্যবহার: b64 encode hello  অথবা  b64 decode aGVsbG8=", "t-dim");
        }
        break;
      }
      case "jwt": {
        if (!rest) { print("Usage: jwt <token>", "t-warn"); break; }
        renderJwt(callPy("cmd_jwt", rest));
        break;
      }
      case "hash": {
        if (!rest) { print("Usage: hash <text>", "t-warn"); break; }
        var h = callPy("cmd_hash", rest);
        if (h.ok) {
          print("Text:   " + h.text);
          print("MD5:    " + h.md5, "t-ok");
          print("SHA1:   " + h.sha1, "t-ok");
          print("SHA256: " + h.sha256, "t-ok");
        } else print("Error: " + h.error, "t-err");
        break;
      }
      case "hash-id": {
        if (!rest) { print("Usage: hash-id <hash>", "t-warn"); break; }
        var hi = callPy("cmd_hash_id", rest);
        if (hi.ok) {
          if (hi.candidates.length) print("Likely: " + hi.candidates.join(" / "), "t-ok");
          else print("Unknown hash type — length/charset did not match any known hash.", "t-warn");
        } else print("Error: " + hi.error, "t-err");
        break;
      }
      case "phish": {
        var arg = (parts[1] || "").toLowerCase();
        if (arg === "sample") renderPhish(callPy("cmd_phish", SAMPLE_PHISH));
        else if (arg === "good") renderPhish(callPy("cmd_phish", SAMPLE_GOOD));
        else if (arg) print("Usage: phish  (then paste headers) · phish sample · phish good", "t-warn");
        else startPaste("phish");
        break;
      }
      case "cookie": {
        var carg = (parts[1] || "").toLowerCase();
        if (carg === "sample") renderCookie(callPy("cmd_cookie", SAMPLE_COOKIES));
        else if (carg) print("Usage: cookie  (then paste Set-Cookie headers) · cookie sample", "t-warn");
        else startPaste("cookie");
        break;
      }
      case "passgen": {
        var len = parts[1] || "16";
        var p = callPy("cmd_passgen", len);
        if (p.ok) {
          if (p.clamped) print("Length clamped to " + p.length + " (allowed 8–64).", "t-warn");
          print("Password (" + p.length + " chars): " + p.password, "t-ok");
          print("Store it in a password manager, never reuse it.", "t-dim");
        } else print("Error: " + p.error, "t-err");
        break;
      }
      default:
        if (NETWORK_TOOLS[cmd]) { printNetworkBlocked(cmd); break; }
        print("Unknown command: " + cmd + " — type help for the list.", "t-err");
        print("অজানা কমান্ড — তালিকা দেখতে help লিখুন।", "t-dim");
    }
  }

  /* ---------------- input wiring ---------------- */

  inputEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      var v = inputEl.value;
      inputEl.value = "";
      runCommand(v);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length && histIdx > 0) {
        histIdx--;
        inputEl.value = history[histIdx];
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx < history.length - 1) {
        histIdx++;
        inputEl.value = history[histIdx];
      } else {
        histIdx = history.length;
        inputEl.value = "";
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      var v = inputEl.value.trim().toLowerCase();
      if (!v) return;
      var matches = COMMANDS.filter(function (c) { return c.indexOf(v) === 0; });
      if (matches.length === 1) inputEl.value = matches[0] + " ";
      else if (matches.length > 1) print(matches.join("   "), "t-dim");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      outEl.innerHTML = "";
    }
  });

  termEl.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".term-actions")) return;
    if (!inputEl.disabled) inputEl.focus();
  });

  /* Copy output + clear buttons (Phase 09) */
  var copyBtn = document.getElementById("termCopy");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    var text = outEl.innerText || "";
    function done(ok) {
      copyBtn.textContent = ok ? "Copied ✓" : "Copy failed";
      setTimeout(function () { copyBtn.textContent = "Copy output"; }, 1600);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove(); done(ok);
    }
  });
  var clearBtn = document.getElementById("termClear");
  if (clearBtn) clearBtn.addEventListener("click", function () {
    outEl.innerHTML = "";
    if (!inputEl.disabled) inputEl.focus();
  });

  /* Quick command chips: tap to run a command. */
  document.querySelectorAll("[data-cmd]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!pyReady) {
        print("Python engine is still loading — please wait a few seconds.", "t-warn");
        return;
      }
      inputEl.value = "";
      runCommand(btn.getAttribute("data-cmd"));
      inputEl.focus();
    });
  });

  var started = false;
  function startOnce() {
    if (started) return;
    started = true;
    inputEl.disabled = true;
    initPython();
  }
  document.addEventListener("DOMContentLoaded", startOnce);
  if (document.readyState !== "loading") startOnce();
})();
