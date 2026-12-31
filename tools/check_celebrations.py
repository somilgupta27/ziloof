#!/usr/bin/env python3
"""Run before committing: python3 tools/check_celebrations.py
Same rules as validate() in assets/celebrations/celebration-engine.js."""
import datetime, json, pathlib, re, sys
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
FOLDER = ROOT / "assets/celebrations"
FREQUENCIES = ("once_per_campaign", "once_per_day", "once_per_session", "every_visit")
errors, warnings = [], []


def finish():
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("ERROR:", e)
    print(f"{len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1 if errors else 0)


path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else FOLDER / "celebration-calendar.json"
try:
    config = json.loads(path.read_text(encoding="utf-8"))
    campaigns = config["celebrations"]
    assert isinstance(campaigns, list)
except Exception as problem:
    errors.append(f"cannot read the calendar: {problem}")
    finish()

themes = config.get("themes", {})
for theme in themes:
    if not (FOLDER / "themes" / f"{theme.replace('_', '-')}.js").is_file():
        errors.append(f"theme {theme}: file themes/{theme.replace('_', '-')}.js is missing")


def num(v, lo, hi):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and lo <= v <= hi


def pair(v, lo, hi):
    return isinstance(v, list) and len(v) == 2 and num(v[0], lo, hi) and num(v[1], v[0], hi)


RULES = {
    "particles": (lambda v: isinstance(v, dict) and all(k in ("desktop", "tablet", "mobile") and num(x, 0, 600) for k, x in v.items()),
                  "desktop, tablet and mobile numbers up to 600"),
    "composition": (lambda v: isinstance(v, dict) and all(num(x, 0, 1000) for x in v.values()) and any(x > 0 for x in v.values()),
                    'shape names with shares, for example {"seed": 45}'),
    "burst": (lambda v: num(v, 0, 0.6), "0 to 0.6"),
    "emissionMs": (lambda v: num(v, 0, 20000), "0 to 20000"),
    "durationMs": (lambda v: num(v, 1000, 30000), "1000 to 30000"),
    "greetingDurationMs": (lambda v: num(v, 1000, 30000), "1000 to 30000"),
    "size": (lambda v: pair(v, 2, 60), "[min, max] pixels, 2 to 60"),
    "speed": (lambda v: pair(v, 10, 900), "[min, max] pixels a second, 10 to 900"),
    "shimmer": (lambda v: isinstance(v, bool), "true or false"),
    "decorations": (lambda v: isinstance(v, list) and all(x in ("seeds", "sparkles", "flourishes") for x in v),
                    "a list from seeds, sparkles, flourishes"),
}


def check_settings(source, name):
    for key, (ok, hint) in RULES.items():
        if key in source and not ok(source[key]):
            warnings.append(f"{name}: {key} ignored; use {hint}")


presets = config.get("intensityPresets") or {}
for name, preset in presets.items():
    check_settings(preset or {}, f"preset {name}")


def when(value, zone):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)?", value):
        return None
    try:
        parsed = datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=zone)


def page(p):
    return re.sub(r"(index)?\.html$", "", p).rstrip("/") or "/"


def text(v):
    return isinstance(v, str) and bool(v.strip())


seen, live = set(), []
for number, c in enumerate(campaigns, 1):
    cid = c.get("id") if text(c.get("id")) else f"entry {number}"
    before = len(errors)
    bad = lambda message: errors.append(f"{cid}: {message}")
    greeting, display = c.get("greeting") or {}, c.get("display") or {}
    if not isinstance(c.get("id"), str) or not re.fullmatch(r"[a-z0-9_-]{1,60}", c["id"]) or c["id"] == "manual":
        bad("id must use a-z, 0-9, _ or -")
    elif c["id"] in seen:
        bad("duplicate campaign id (only the first is used)")
    else:
        seen.add(c["id"])
    if not isinstance(c.get("enabled"), bool):
        bad("enabled must be true or false")
    if not text(c.get("name")):
        bad("missing name")
    for key in ("title",):
        if not text(greeting.get(key)):
            bad(f"missing greeting.{key}")
    if c.get("theme") not in themes:
        bad(f"unknown theme \"{c.get('theme')}\"")
    if "frequency" in display and display["frequency"] not in FREQUENCIES:
        bad(f"unsupported frequency \"{display['frequency']}\"")
    pages = display.get("pages")
    if not (isinstance(pages, list) and pages and all(text(p) for p in pages)):
        bad("display.pages must list at least one page")
        pages = []
    if "intensity" in display and display["intensity"] not in ("subtle", "festive", "grand", *presets):
        warnings.append(f"{cid}: unknown intensity, \"subtle\" is used")
    check_settings(display, cid)
    if "palette" in c and not (isinstance(c["palette"], list) and c["palette"] and all(
            isinstance(x, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", x) for x in c["palette"])):
        bad("palette must be a list of #rrggbb colours")
    if "priority" in c and not isinstance(c["priority"], (int, float)):
        bad("priority must be a number")
    times = {}
    zone_name = c.get("timezone") or config.get("defaultTimezone") or "Asia/Kolkata"
    try:
        zone = ZoneInfo(zone_name)
    except Exception:
        bad(f"invalid timezone \"{zone_name}\"")
    else:
        for key in ("startAt", "endAt"):
            if c.get(key) is None:
                if c.get("enabled"):
                    bad(f"missing {key}")
                continue
            moment = when(c[key], zone)
            if not moment:
                bad(f"invalid date in {key}")
                continue
            times[key] = moment
            if moment.utcoffset() != moment.astimezone(zone).utcoffset():
                warnings.append(f"{cid}: {key} offset does not match {zone_name}")
        if len(times) == 2 and times["endAt"] <= times["startAt"]:
            bad("endAt must be after startAt")
    if c.get("enabled") is True and len(errors) == before:
        live.append((c.get("priority", 0), times["startAt"].timestamp(), times["endAt"].timestamp(), c["id"],
                     {page(p) for p in pages}))

for i, a in enumerate(live):
    for b in live[i + 1:]:
        if a[1] < b[2] and b[1] < a[2] and ("*" in a[4] | b[4] or a[4] & b[4]):
            winner = sorted([a, b], key=lambda x: (-x[0], -x[1], x[3]))[0]
            warnings.append(f"{a[3]} and {b[3]} overlap; only {winner[3]} shows while both run")

print(f"{len(campaigns)} campaigns, {len(live)} enabled and valid")
finish()
