#!/usr/bin/env python3
"""DARK IBRAHIM — Browser Terminal engine (terminal.py).

Runs inside the browser via Pyodide (real Python, stdlib only).
Every function below is ported faithfully from the real tools on
GitHub — no demo data, no fake results:

  * b64 encode/decode  — DARK IBRAHIM Base64 Toolkit
                          (base64 stdlib, validate=True on decode)
  * jwt decode          — ISF decode_jwt (isf/plugins/security.py)
                          + DARK-JWT-INSPECTOR (decode only,
                          signature is NEVER verified here)
  * hash / hash-id      — ISF hashlib + identify_hash
                          (isf/plugins/security.py)
  * phish               — Phishing Email Header Analyzer v2.0.2
                          (main.py analyze() + all 13 checks)
  * cookie              — Cookie Flags Analyzer v4.0.4
                          (main.py parse + analyze_cookie + scoring)
  * passgen             — ISF password generator
                          (isf/plugins/security.py run_password_gen)

Each cmd_* function returns a JSON string so the JavaScript
terminal can render it. Nothing here touches the network.
"""

import base64
import binascii
import datetime
import email
import email.utils
import hashlib
import json
import re
import secrets
import string
from email import policy
from email.utils import getaddresses, parseaddr, parsedate_to_datetime


def _out(data):
    return json.dumps(data, ensure_ascii=False)


# ============================================================
# Base64 — DARK IBRAHIM Base64 Toolkit
# ============================================================

def cmd_b64_encode(text):
    try:
        encoded = base64.b64encode(text.encode("utf-8")).decode("utf-8")
        return _out({"ok": True, "text": text, "base64": encoded})
    except Exception as exc:  # noqa: BLE001 - surface any failure honestly
        return _out({"ok": False, "error": str(exc)})


def cmd_b64_decode(text):
    try:
        decoded = base64.b64decode(str(text).strip(), validate=True).decode("utf-8")
        return _out({"ok": True, "base64": str(text).strip(), "text": decoded})
    except (binascii.Error, UnicodeDecodeError):
        return _out({"ok": False, "error": "Invalid Base64 input."})


# ============================================================
# JWT — ISF decode_jwt (decode only; signature NOT verified)
# ============================================================

def _b64url_decode(segment):
    padded = segment + "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(padded.encode("ascii"))


def _format_ts(value):
    try:
        return datetime.datetime.fromtimestamp(
            value, tz=datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    except (OverflowError, OSError, ValueError):
        return "invalid timestamp"


def cmd_jwt(token):
    token = (token or "").strip()
    parts = token.split(".")
    if len(parts) != 3:
        return _out({"ok": False,
                     "error": "A JWT must have 3 parts separated by dots "
                              "(header.payload.signature)."})
    try:
        header = json.loads(_b64url_decode(parts[0]).decode("utf-8"))
        payload = json.loads(_b64url_decode(parts[1]).decode("utf-8"))
    except (ValueError, binascii.Error, UnicodeDecodeError) as exc:
        return _out({"ok": False, "error": "Could not decode JWT: {}".format(exc)})
    if not isinstance(header, dict) or not isinstance(payload, dict):
        return _out({"ok": False,
                     "error": "JWT header and payload must be JSON objects."})
    warnings = []
    if str(header.get("alg", "")).lower() == "none":
        warnings.append("Algorithm is 'none' - this token has no signature protection.")
    if not parts[2]:
        warnings.append("Signature part is empty - this token is unsigned.")
    warnings.append("Signature was NOT verified - this tool only decodes the token.")
    exp = payload.get("exp")
    if isinstance(exp, (int, float)):
        try:
            exp_dt = datetime.datetime.fromtimestamp(exp, tz=datetime.timezone.utc)
        except (OverflowError, OSError, ValueError):
            warnings.append("Token 'exp' value is out of range (invalid expiry).")
        else:
            if exp_dt < datetime.datetime.now(datetime.timezone.utc):
                warnings.append("Token EXPIRED on {}.".format(
                    exp_dt.strftime("%Y-%m-%d %H:%M:%S UTC")))
            else:
                warnings.append("Token expires on {}.".format(
                    exp_dt.strftime("%Y-%m-%d %H:%M:%S UTC")))
    return _out({"ok": True, "header": header, "payload": payload,
                 "signature_present": bool(parts[2]),
                 "warnings": warnings})


# ============================================================
# Hash — ISF hashlib + identify_hash
# ============================================================

def cmd_hash(text):
    data = text.encode("utf-8")
    return _out({
        "ok": True, "text": text,
        "md5": hashlib.md5(data).hexdigest(),
        "sha1": hashlib.sha1(data).hexdigest(),
        "sha256": hashlib.sha256(data).hexdigest(),
    })


def cmd_hash_id(value):
    text = (value or "").strip()
    if not text:
        return _out({"ok": True, "value": value, "candidates": []})
    if text.startswith(("$2a$", "$2b$", "$2y$")):
        candidates = ["bcrypt"]
    elif text.startswith("$argon2i$"):
        candidates = ["Argon2i"]
    elif text.startswith("$argon2d$"):
        candidates = ["Argon2d"]
    elif text.startswith("$argon2id$"):
        candidates = ["Argon2id"]
    elif text.startswith("$1$"):
        candidates = ["MD5crypt"]
    elif text.startswith("$5$"):
        candidates = ["SHA-256crypt"]
    elif text.startswith("$6$"):
        candidates = ["SHA-512crypt"]
    elif text.startswith("$scrypt$"):
        candidates = ["scrypt"]
    elif re.fullmatch(r"[0-9a-fA-F]+", text):
        candidates = {
            32: ["MD5", "NTLM", "MD4"],
            40: ["SHA-1"],
            56: ["SHA-224"],
            64: ["SHA-256"],
            96: ["SHA-384"],
            128: ["SHA-512"],
        }.get(len(text), [])
    else:
        candidates = []
    return _out({"ok": True, "value": text, "candidates": candidates})


# ============================================================
# Password generator — ISF run_password_gen
# ============================================================

def cmd_passgen(length):
    try:
        length = int(str(length).strip() or 16)
    except ValueError:
        try:
            length = int(float(str(length).strip()))
        except (TypeError, ValueError):
            return _out({"ok": False, "error": "Length must be a whole number."})
    clamped = False
    if length < 8:
        length = 8
        clamped = True
    if length > 64:
        length = 64
        clamped = True
    alphabet = (string.ascii_lowercase + string.ascii_uppercase
                + string.digits + string.punctuation)
    while True:
        password = "".join(secrets.choice(alphabet) for _ in range(length))
        if (any(c.islower() for c in password)
                and any(c.isupper() for c in password)
                and any(c.isdigit() for c in password)
                and any(c in string.punctuation for c in password)):
            break
    return _out({"ok": True, "length": length, "password": password,
                 "clamped": clamped})


# ============================================================
# Phishing Email Header Analyzer v2.0.2 — main.py (logic only)
# ============================================================

FREEMAIL_DOMAINS = {
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "outlook.com",
    "hotmail.com", "live.com", "msn.com", "protonmail.com", "proton.me",
    "mail.com", "mail.ru", "yandex.com", "yandex.ru", "gmx.com", "gmx.net",
    "aol.com", "icloud.com", "zoho.com", "tutanota.com", "fastmail.com",
}

BRAND_DOMAINS = {
    "paypal": {"paypal.com"},
    "google": {"google.com", "gmail.com"},
    "microsoft": {"microsoft.com", "outlook.com", "live.com", "hotmail.com"},
    "apple": {"apple.com", "icloud.com"},
    "amazon": {"amazon.com", "amazon.co.uk"},
    "facebook": {"facebook.com", "fb.com"},
    "instagram": {"instagram.com"},
    "netflix": {"netflix.com"},
    "linkedin": {"linkedin.com"},
    "chase": {"chase.com", "jpmorganchase.com"},
    "bank of america": {"bankofamerica.com"},
    "wells fargo": {"wellsfargo.com"},
    "hsbc": {"hsbc.com"},
    "barclays": {"barclays.com", "barclays.co.uk"},
    "binance": {"binance.com"},
    "coinbase": {"coinbase.com"},
    "dhl": {"dhl.com"},
    "fedex": {"fedex.com"},
}

URGENCY_WORDS = (
    "urgent", "verify your account", "account suspended", "action required",
    "confirm your identity", "password expires", "unusual activity",
    "limited time", "click here to verify", "your account will be closed",
)

SEVERITY_POINTS = {"CRITICAL": 40, "HIGH": 25, "MEDIUM": 12, "LOW": 5}

MAX_INPUT_BYTES = 1_000_000


def _validate_input_text(raw):
    if raw is None:
        raise ValueError("No headers given.")
    if isinstance(raw, bytes):
        try:
            raw = raw.decode("utf-8", errors="strict")
        except UnicodeDecodeError:
            raise ValueError("Headers must be plain text (UTF-8) — not binary data.")
    text = raw.strip()
    if not text:
        raise ValueError("No headers given — the input is empty.")
    if len(text.encode("utf-8")) > MAX_INPUT_BYTES:
        raise ValueError("Headers are too large (max 1 MB).")
    if "\x00" in text:
        raise ValueError("Headers contain NUL bytes — not a valid email.")
    return text


def _parse_headers(text):
    text = _validate_input_text(text)
    msg = email.message_from_string(text, policy=policy.compat32)
    headers = {}
    for name, value in msg.raw_items():
        headers.setdefault(name.lower(), []).append(str(value))
    return headers


def _first(headers, name):
    values = headers.get(name.lower())
    return values[0] if values else None


def _address_domain(addr_text):
    if not addr_text:
        return None
    _name, addr = parseaddr(addr_text)
    if "@" not in addr:
        return None
    domain = addr.rsplit("@", 1)[1].strip().lower().rstrip(".")
    return domain or None


def _display_name(addr_text):
    if not addr_text:
        return ""
    name, _addr = parseaddr(addr_text)
    return (name or "").strip()


def _parse_auth_results(headers):
    results = {}
    for raw in headers.get("authentication-results", []):
        low = raw.lower()
        for mech in ("spf", "dkim", "dmarc"):
            if mech in results:
                continue
            match = re.search(r"\b{}\s*=\s*([a-z]+)".format(mech), low)
            if match:
                results[mech] = match.group(1)
    for mech in ("spf", "dkim", "dmarc"):
        results.setdefault(mech, "missing")
    return results


def _received_hops(headers):
    hops = []
    for raw in headers.get("received", []):
        hop = {"from": None, "by": None, "raw": raw}
        m = re.search(r"\bfrom\s+([^\s\(;]+)", raw, re.IGNORECASE)
        if m:
            hop["from"] = m.group(1).strip("[]").lower()
        m = re.search(r"\bby\s+([^\s\(;]+)", raw, re.IGNORECASE)
        if m:
            hop["by"] = m.group(1).strip("[]").lower()
        hops.append(hop)
    return hops


def _looks_like_ip(host):
    if not host:
        return False
    host = host.strip("[]")
    return bool(re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", host)) or ":" in host


def _find_brand(text):
    low = (text or "").lower()
    for brand in BRAND_DOMAINS:
        if brand in low:
            return brand
    return None


def _finding(severity, code, message, advice=""):
    return {"severity": severity, "code": code, "message": message, "advice": advice}


def _check_sender(headers):
    findings = []
    from_raw = _first(headers, "from")
    if not from_raw:
        findings.append(_finding(
            "CRITICAL", "NO_FROM",
            "No From header at all — a real mail server always sets one.",
            "Do not trust this message; treat it as phishing."))
        return findings, None
    from_domain = _address_domain(from_raw)
    if not from_domain:
        findings.append(_finding(
            "CRITICAL", "BAD_FROM",
            "From header has no usable address: {!r}".format(from_raw[:80]),
            "Do not trust this message; treat it as phishing."))
        return findings, None
    if "." not in from_domain:
        findings.append(_finding(
            "HIGH", "FROM_NO_TLD",
            "From domain has no dot: {}".format(from_domain),
            "Real senders use a full domain (name@company.com)."))
    from_values = headers.get("from", [])
    addrs = [a for _n, a in getaddresses(from_values) if a]
    if len(addrs) > 1:
        findings.append(_finding(
            "HIGH", "MULTI_FROM",
            "Multiple From addresses ({}) — a spoofing trick.".format(len(addrs)),
            "A legitimate mail has exactly one From address."))
    reply_domain = _address_domain(_first(headers, "reply-to"))
    if reply_domain and reply_domain != from_domain:
        findings.append(_finding(
            "HIGH", "REPLY_TO_MISMATCH",
            "Reply-To domain ({}) differs from From domain ({}).".format(
                reply_domain, from_domain),
            "Replies would go to the attacker's inbox, not the sender's."))
    return_domain = _address_domain(_first(headers, "return-path"))
    if return_domain and return_domain != from_domain:
        findings.append(_finding(
            "MEDIUM", "RETURN_PATH_MISMATCH",
            "Return-Path domain ({}) differs from From domain ({}).".format(
                return_domain, from_domain),
            "Bounces would go elsewhere — common in spoofed mail."))
    return findings, from_domain


def _check_display_name(headers, from_domain):
    findings = []
    from_raw = _first(headers, "from")
    if not from_raw or not from_domain:
        return findings
    name = _display_name(from_raw)
    if not name:
        return findings
    _n, addr = parseaddr(from_raw)
    if "@" in name and name.lower() != addr.lower():
        findings.append(_finding(
            "HIGH", "DISPLAY_NAME_EMAIL",
            "Display name looks like a different address: {!r} but the real "
            "sender is {}.".format(name, addr),
            "The name shown is not who sent the mail — check the real address."))
        return findings
    brand = _find_brand(name)
    if brand:
        real = BRAND_DOMAINS[brand]
        if from_domain not in real:
            findings.append(_finding(
                "HIGH", "DISPLAY_NAME_SPOOF",
                "Display name claims {} but the mail comes from {}.".format(
                    brand.title(), from_domain),
                "A real {} mail comes from {}, not {}.".format(
                    brand.title(), sorted(real)[0], from_domain)))
    return findings


def _check_auth(headers):
    findings = []
    auth = _parse_auth_results(headers)
    if "authentication-results" not in headers:
        findings.append(_finding(
            "MEDIUM", "NO_AUTH_RESULTS",
            "No Authentication-Results header — SPF/DKIM/DMARC could not "
            "be verified at all.",
            "Ask the sender's mail provider to publish SPF, DKIM and DMARC."))
        return findings, auth
    for mech in ("spf", "dkim", "dmarc"):
        result = auth[mech]
        if result == "pass":
            findings.append(_finding(
                "OK", "{}_PASS".format(mech.upper()),
                "{} passed.".format(mech.upper())))
        elif result in ("fail", "permerror"):
            findings.append(_finding(
                "HIGH", "{}_FAIL".format(mech.upper()),
                "{} FAILED ({}) — the sender is not authorised to send for "
                "this domain.".format(mech.upper(), result),
                "A failed authentication check is a strong phishing sign."))
        elif result == "missing":
            findings.append(_finding(
                "MEDIUM", "{}_MISSING".format(mech.upper()),
                "No {} result in Authentication-Results.".format(mech.upper()),
                "Publish/check {} for this domain.".format(mech.upper())))
        else:
            findings.append(_finding(
                "LOW", "{}_{}".format(mech.upper(), result.upper()),
                "{} result is {} — not a clean pass.".format(mech.upper(), result),
                "Treat with caution; check the other results too."))
    return findings, auth


def _check_received(headers, from_domain):
    findings = []
    hops = _received_hops(headers)
    if not hops:
        findings.append(_finding(
            "MEDIUM", "NO_RECEIVED",
            "No Received headers — the mail's route cannot be traced.",
            "Real mail always carries Received hops from each server."))
        return findings
    origin = hops[-1]["from"]
    if origin:
        if _looks_like_ip(origin):
            findings.append(_finding(
                "MEDIUM", "ORIGIN_IS_IP",
                "Origin hop is a bare IP ({}) instead of a hostname.".format(origin),
                "Legitimate servers introduce themselves by hostname."))
        elif from_domain and origin.endswith(from_domain):
            findings.append(_finding(
                "OK", "ORIGIN_MATCHES",
                "Origin hop ({}) matches the From domain.".format(origin)))
        elif from_domain:
            origin_domain = origin.split(".", 1)[-1] if "." in origin else origin
            if origin_domain != from_domain and not origin.endswith(from_domain):
                findings.append(_finding(
                    "LOW", "ORIGIN_DIFFERS",
                    "Origin hop ({}) is not from the From domain ({}).".format(
                        origin, from_domain),
                    "Not proof of phishing alone — relays and providers "
                    "differ — but note it with the other findings."))
    if len(hops) == 1:
        findings.append(_finding(
            "LOW", "SINGLE_HOP",
            "Only one Received hop — mail normally passes more servers.",
            "A single hop can mean the headers were forged."))
    return findings


def _levenshtein(a, b):
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1,
                           prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def _check_lookalike(from_domain):
    findings = []
    if not from_domain:
        return findings
    if from_domain.startswith("xn--") or ".xn--" in from_domain:
        findings.append(_finding(
            "HIGH", "PUNYCODE_DOMAIN",
            "From domain uses punycode (xn--): {} — a classic homograph trick "
            "that hides lookalike letters.".format(from_domain),
            "Copy the address and inspect every character before trusting it."))
        return findings
    for brand, real_domains in BRAND_DOMAINS.items():
        for real in real_domains:
            if from_domain == real:
                return findings
            distance = _levenshtein(from_domain, real)
            brand_in_domain = brand.replace(" ", "") in from_domain.replace("-", "")
            if distance <= 2 or (brand_in_domain and from_domain != real):
                findings.append(_finding(
                    "HIGH", "LOOKALIKE_DOMAIN",
                    "From domain {} looks like the real {} (edit distance {}).".format(
                        from_domain, real, distance),
                    "Check every letter of the domain — attackers swap "
                    "letters (rn for m, 1 for l, 0 for o)."))
                return findings
    return findings


def _check_freemail(headers, from_domain):
    findings = []
    if not from_domain or from_domain not in FREEMAIL_DOMAINS:
        return findings
    name = _display_name(_first(headers, "from"))
    subject = (_first(headers, "subject") or "")
    brand = _find_brand(name) or _find_brand(subject)
    if brand:
        findings.append(_finding(
            "HIGH", "FREEMAIL_COMPANY",
            "Mail claims to be {} but comes from a free mailbox ({}).".format(
                brand.title(), from_domain),
            "A real {} never mails customers from {}.".format(
                brand.title(), from_domain)))
    return findings


def _check_message_id(headers, from_domain):
    findings = []
    mid = _first(headers, "message-id")
    if not mid:
        findings.append(_finding(
            "LOW", "NO_MESSAGE_ID",
            "No Message-ID header — unusual for real mail.",
            "Most mail servers add a Message-ID automatically."))
        return findings
    m = re.search(r"@([^>\s]+)", mid)
    if m:
        mid_domain = m.group(1).lower().rstrip(".")
        if from_domain and mid_domain != from_domain \
                and not mid_domain.endswith("." + from_domain) \
                and not from_domain.endswith("." + mid_domain):
            findings.append(_finding(
                "MEDIUM", "MESSAGE_ID_MISMATCH",
                "Message-ID domain ({}) differs from From domain ({}).".format(
                    mid_domain, from_domain),
                "The message may have been created elsewhere and relabelled."))
    return findings


def _check_date(headers):
    findings = []
    raw = _first(headers, "date")
    if not raw:
        findings.append(_finding(
            "LOW", "NO_DATE", "No Date header.",
            "Real mail always carries a Date."))
        return findings
    try:
        dt = parsedate_to_datetime(raw)
        if dt is None:
            raise ValueError("unparsable")
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        now = datetime.datetime.now(datetime.timezone.utc)
        if (dt - now).days >= 1:
            findings.append(_finding(
                "MEDIUM", "FUTURE_DATE",
                "Date is in the future: {}.".format(raw.strip()[:60]),
                "Future-dated mail is a common forgery trick."))
        elif (now - dt).days > 3650:
            findings.append(_finding(
                "LOW", "VERY_OLD_DATE",
                "Date is over 10 years old: {}.".format(raw.strip()[:60]),
                "Very old dates are unusual — check the mail is genuine."))
    except (ValueError, TypeError, OverflowError):
        findings.append(_finding(
            "LOW", "BAD_DATE",
            "Date header cannot be parsed: {!r}.".format(raw.strip()[:60]),
            "A forged or broken Date header is a small warning sign."))
    return findings


def _check_subject(headers):
    findings = []
    subject = (_first(headers, "subject") or "").lower()
    hits = [w for w in URGENCY_WORDS if w in subject]
    if hits:
        findings.append(_finding(
            "LOW", "URGENCY_SUBJECT",
            "Subject uses pressure language: {}.".format(", ".join(hits)),
            "Phishing often rushes you — slow down and verify elsewhere."))
    return findings


def _grade_for(score):
    if score >= 90:
        return "A+"
    if score >= 80:
        return "A"
    if score >= 70:
        return "B"
    if score >= 60:
        return "C"
    if score >= 50:
        return "D"
    return "F"


def _verdict_for(score, findings):
    has_critical = any(f["severity"] == "CRITICAL" for f in findings)
    if score >= 80 and not has_critical:
        return "SAFE — headers look legitimate"
    if score >= 60:
        return "SUSPICIOUS — verify before trusting"
    return "LIKELY PHISHING — do not click or reply"


def cmd_phish(text):
    try:
        headers = _parse_headers(text)
    except ValueError as exc:
        return _out({"ok": False, "error": str(exc)})
    findings = []
    from_domain = None
    sender_findings, from_domain = _check_sender(headers)
    findings.extend(sender_findings)
    findings.extend(_check_display_name(headers, from_domain))
    auth_findings, auth = _check_auth(headers)
    findings.extend(auth_findings)
    findings.extend(_check_received(headers, from_domain))
    findings.extend(_check_lookalike(from_domain))
    findings.extend(_check_freemail(headers, from_domain))
    findings.extend(_check_message_id(headers, from_domain))
    findings.extend(_check_date(headers))
    findings.extend(_check_subject(headers))
    real_findings = [f for f in findings if f["severity"] != "OK"]
    score = 100
    for f in real_findings:
        score -= SEVERITY_POINTS.get(f["severity"], 0)
    score = max(0, score)
    return _out({
        "ok": True,
        "from_domain": from_domain,
        "from": _first(headers, "from"),
        "reply_to": _first(headers, "reply-to"),
        "subject": _first(headers, "subject"),
        "auth": auth,
        "received_hops": len(_received_hops(headers)),
        "score": score,
        "grade": _grade_for(score),
        "verdict": _verdict_for(score, real_findings),
        "findings": findings,
    })


# ============================================================
# Cookie Flags Analyzer v4.0.4 — main.py (parse + score only)
# No network here: the browser cannot fetch other sites, so the
# terminal analyses Set-Cookie headers you paste instead.
# ============================================================

def _split_cookie_parts(header):
    parts, buf, in_quotes = [], "", False
    for ch in header:
        if ch == '"':
            in_quotes = not in_quotes
            buf += ch
        elif ch == ";" and not in_quotes:
            parts.append(buf.strip())
            buf = ""
        else:
            buf += ch
    if buf.strip():
        parts.append(buf.strip())
    return parts


def _unquote(value):
    value = value.strip()
    if len(value) >= 2 and value[0] == '"' and value[-1] == '"':
        return value[1:-1]
    return value


def _parse_set_cookie_header(header):
    parts = _split_cookie_parts(header)
    if not parts:
        return {}
    name, _sep, value = parts[0].partition("=")
    name = name.strip()
    value = _unquote(value)
    attrs = {}
    flags = set()
    for part in parts[1:]:
        if "=" in part:
            key, _, val = part.partition("=")
            attrs[key.strip().lower()] = _unquote(val)
        else:
            flags.add(part.strip().lower())
    raw_samesite = attrs.get("samesite")
    if raw_samesite is None:
        samesite = "missing"
    elif raw_samesite.lower() in ("strict", "lax", "none"):
        samesite = raw_samesite.capitalize()
    else:
        samesite = raw_samesite
    return {
        "name": name,
        "value": value,
        "secure": "secure" in flags,
        "httponly": "httponly" in flags,
        "samesite": samesite,
        "domain": attrs.get("domain", ""),
        "path": attrs.get("path", ""),
        "expires": attrs.get("expires", ""),
        "max_age": attrs.get("max-age", ""),
    }


def _expiry_info(cookie):
    now = datetime.datetime.now(datetime.timezone.utc)
    max_age = cookie.get("max_age", "")
    if max_age != "":
        try:
            seconds = int(max_age)
        except ValueError:
            return True, False, None
        return True, seconds <= 0, seconds / 86400.0
    expires = cookie.get("expires", "")
    if expires:
        try:
            dt = email.utils.parsedate_to_datetime(expires)
        except (TypeError, ValueError):
            return True, False, None
        if dt is None:
            return True, False, None
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        delta = (dt - now).total_seconds()
        return True, delta <= 0, delta / 86400.0
    return False, False, None


def _cookie_grade(score):
    if score is None:
        return "N/A"
    if score >= 95:
        return "A+"
    if score >= 85:
        return "A"
    if score >= 70:
        return "B"
    if score >= 50:
        return "C"
    if score >= 30:
        return "D"
    return "F"


def _analyze_cookie(cookie, scheme="https"):
    findings = []

    def add(severity, message):
        findings.append({"severity": severity, "message": message})

    secure = cookie["secure"]
    httponly = cookie["httponly"]
    samesite = cookie["samesite"]
    persistent, expired, days = _expiry_info(cookie)
    name = cookie["name"]

    if samesite == "None" and not secure:
        add("CRITICAL",
            "SameSite=None WITHOUT Secure — the cookie is sent on "
            "cross-site requests AND over plain HTTP. Browsers reject "
            "this combination; attackers can steal it.")
    elif samesite == "None":
        add("LOW",
            "SameSite=None — the cookie is intentionally sent cross-site. "
            "Only use it when an embed really needs it.")
    elif samesite == "Strict":
        add("INFO", "SameSite=Strict — strongest CSRF protection.")
    elif samesite == "Lax":
        add("INFO", "SameSite=Lax — good default, blocks most cross-site sending.")
    elif samesite == "missing":
        add("MEDIUM",
            "Missing SameSite — the cookie is sent on cross-site requests "
            "by default (CSRF risk). Set SameSite=Lax or Strict.")
    else:
        add("MEDIUM",
            "Invalid SameSite value '{}' — browsers treat it as "
            "Lax. Set SameSite=Strict or Lax.".format(samesite))

    if scheme == "https" and not secure:
        add("HIGH",
            "Missing Secure flag — the cookie can be sent over plain HTTP "
            "and stolen on the network.")
    elif scheme == "http" and not secure:
        add("MEDIUM",
            "Site is plain HTTP — the Secure flag cannot protect cookies "
            "here. Serve the site over HTTPS.")

    if not httponly:
        add("HIGH",
            "Missing HttpOnly — JavaScript can read this cookie, so an XSS "
            "flaw can steal it.")

    if cookie["domain"]:
        add("LOW",
            "Domain attribute set ({}) — the cookie is sent to all "
            "subdomains.".format(cookie["domain"]))
    if cookie["path"] == "":
        add("INFO", "No Path — defaults to the request directory.")
    elif cookie["path"] != "/":
        add("LOW",
            "Path restricts the cookie to '{}' — note that Path is not a "
            "security boundary.".format(cookie["path"]))

    if expired:
        add("MEDIUM", "Cookie is already expired (Max-Age/Expires in the past).")
    elif persistent and days is not None and days > 365:
        add("LOW",
            "Very long lifetime ({:.0f} days) — a stolen cookie stays "
            "valid for a long time. Prefer 90 days or less for sessions.".format(days))
    elif persistent:
        add("INFO", "Persistent cookie — lives about {:.0f} day(s).".format(days))
    else:
        add("INFO", "Session cookie — deleted when the browser closes.")

    if not cookie["value"]:
        add("LOW", "Empty cookie value.")
    if name.startswith("__Secure-") and not secure:
        add("HIGH",
            "__Secure- prefix requires the Secure flag — browsers will "
            "reject this cookie.")
    if name.startswith("__Host-") and (
        not secure or cookie["domain"] or cookie["path"] != "/"
    ):
        add("HIGH",
            "__Host- prefix requires Secure, no Domain and Path=/ — "
            "browsers will reject this cookie.")

    score = 0
    if secure:
        score += 30
    if httponly:
        score += 30
    if samesite == "Strict":
        score += 25
    elif samesite == "Lax":
        score += 20
    elif samesite == "None" and secure:
        score += 10
    hygiene = 15
    if cookie["domain"]:
        hygiene -= 5
    if persistent and days is not None and days > 365:
        hygiene -= 5
    if expired:
        hygiene = 0
    score += max(hygiene, 0)
    if any(f["severity"] == "CRITICAL" for f in findings):
        score = min(score, 25)

    return {
        "name": name,
        "secure": secure,
        "httponly": httponly,
        "samesite": samesite,
        "domain": cookie["domain"] or "—",
        "path": cookie["path"] or "—",
        "expires": cookie["expires"] or cookie["max_age"] or "—",
        "persistent": persistent,
        "expired": expired,
        "lifetime_days": round(days, 1) if days is not None else None,
        "score": score,
        "findings": findings,
    }


def cmd_cookie(text, scheme="https"):
    lines = []
    for raw in (text or "").splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.lower().startswith("set-cookie:"):
            line = line[len("set-cookie:"):].strip()
        lines.append(line)
    if not lines:
        return _out({"ok": False, "error": "No Set-Cookie header given."})
    analyses = []
    for header in lines:
        parsed = _parse_set_cookie_header(header)
        if parsed.get("name"):
            analyses.append(_analyze_cookie(parsed, scheme))
    if not analyses:
        return _out({"ok": False, "error": "Could not parse any cookie."})
    overall = round(sum(a["score"] for a in analyses) / len(analyses))
    worst_order = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1, "INFO": 0}
    worst = "INFO"
    for a in analyses:
        for f in a["findings"]:
            if worst_order[f["severity"]] > worst_order[worst]:
                worst = f["severity"]
    if worst in ("CRITICAL", "HIGH"):
        verdict = "AT RISK"
    elif worst == "MEDIUM":
        verdict = "NEEDS HARDENING"
    else:
        verdict = "SECURE"
    return _out({
        "ok": True,
        "cookies": analyses,
        "cookie_count": len(analyses),
        "overall_score": overall,
        "grade": _cookie_grade(overall),
        "verdict": verdict,
        "worst_severity": worst,
    })
