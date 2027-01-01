#!/usr/bin/env python3
"""Run before committing: python3 tools/check_challenges.py"""
import datetime, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data/challenges.json").read_text(encoding="utf-8"))
errors, seen = [], set()


def merge(a, b):
    out = {**a, **b}
    for k in ("solution", "poll", "sharing", "messages", "analytics"):
        if k in a or k in b:
            out[k] = {**a.get(k, {}), **b.get(k, {})}
    return out


def files(value):
    return [value] if isinstance(value, str) else value or []


for raw in data["challenges"]:
    c = merge(merge(data.get("defaults", {}), data.get("categories", {}).get(raw.get("category"), {})), raw)
    cid = c.get("id", "(no id)")
    bad = lambda message: errors.append(f"{cid}: {message}")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", cid) or re.search(r"\d{7,}", cid.replace("-", "")):
        bad("id must be lower-case words and numbers joined by hyphens")
    if cid in seen:
        bad("duplicate id")
    seen.add(cid)
    for key in ("title", "category", "publishedDate", "status"):
        if not c.get(key):
            bad(f"missing {key}")
    if c.get("status") not in ("draft", "published"):
        bad("status must be draft or published")
    try:
        datetime.date.fromisoformat(c.get("publishedDate", ""))
    except ValueError:
        bad("publishedDate must be YYYY-MM-DD")
    quiz = c.get("format") == "choice"
    if quiz:
        opts = c.get("options", [])
        ids = [o.get("id") for o in opts]
        if len(ids) < 2 or len(set(ids)) != len(ids) or c.get("answer") not in ids:
            bad("needs two or more options with different ids, and answer must be one of them")
        if any(not (o.get("name") and o.get("value")) for o in opts):
            bad("every option needs name and value")
        if not c.get("solution", {}).get("description"):
            bad("needs solution.description")
        if c.get("shopProduct") and c["shopProduct"] not in data.get("products", {}):
            bad("unknown shopProduct")
        if c.get("status") == "published":
            video = c.get("video") or {}
            for src in [o.get("image") for o in opts] + [video.get("src"), video.get("poster"), c.get("audio")]:
                if src and not (ROOT / src.lstrip("/")).is_file():
                    bad(f"file not found: {src}")
    if not quiz and not (c.get("challengeImage") or c.get("question")):
        bad("needs challengeImage or question")
    if not quiz and not (c.get("solutionImage") or c.get("solution", {}).get("description")):
        bad("needs solutionImage or solution.description")
    if c.get("featuredProduct") and c["featuredProduct"] not in data.get("products", {}):
        bad("unknown featuredProduct")
    f = c.get("solutionFocus")
    if f and not (0 <= f.get("x", -1) <= 1 and 0 <= f.get("y", -1) <= 1 and 1 <= f.get("zoom", 3) <= 10):
        bad("solutionFocus needs x and y from 0 to 1, zoom from 1 to 10")
    poll = c.get("poll")
    if poll and poll.get("enabled", True):
        ids = [o.get("id") for o in poll.get("options", [])]
        if not poll.get("question") or len(ids) < 2 or len(set(ids)) != len(ids) or not all(
                re.fullmatch(r"[a-z0-9_]+", i or "") for i in ids):
            bad("poll needs a question and at least two options with different lower_case ids")
    if c.get("status") == "published":
        for key in ("challengeImage", "solutionImage", "thumbnail"):
            for src in files(c.get(key)):
                if not (ROOT / src.lstrip("/")).is_file():
                    bad(f"image not found: {src}")
            if files(c.get(key)) and key != "thumbnail" and not c.get(key.replace("Image", "Alt")):
                bad(f"missing {key.replace('Image', 'Alt')}")

# The Challenge Club stays unlisted
for f in [*ROOT.glob("*.html"), ROOT / "sitemap.xml", ROOT / "js/main.js"]:
    if re.search(r"""(ziloof\.com|["'])/?challenges(/|["'#?])""", f.read_text(encoding="utf-8")):
        errors.append(f"{f.name} links to the Challenge Club")
if re.search(r"Disallow:.*challenge", (ROOT / "robots.txt").read_text(), re.I):
    errors.append("robots.txt must not block the Challenge Club")
if "noindex, follow" not in (ROOT / "challenges/index.html").read_text(encoding="utf-8"):
    errors.append("challenges/index.html lost its noindex tag")

published = [c["id"] for c in data["challenges"] if c.get("status") == "published"]
print("\n".join(errors) if errors else f"OK. Published: {', '.join(published) or 'none'}")
sys.exit(1 if errors else 0)
