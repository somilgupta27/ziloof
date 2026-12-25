#!/usr/bin/env python3
"""Run before committing: python3 tools/check_challenges.py"""
import datetime, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data/challenges.json").read_text(encoding="utf-8"))
errors, seen = [], set()
for raw in data["challenges"]:
    c = {**data.get("defaults", {}), **data.get("categories", {}).get(raw.get("category"), {}), **raw}
    cid = c.get("id", "(no id)")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", cid) or re.search(r"\d{7,}", cid.replace("-", "")):
        errors.append(f"{cid}: id must be lower-case words and numbers joined by hyphens")
    if cid in seen:
        errors.append(f"{cid}: duplicate id")
    seen.add(cid)
    for key in ("title", "category", "publishedDate", "status", "challengeImage", "solutionImage"):
        if not c.get(key):
            errors.append(f"{cid}: missing {key}")
    if c.get("status") not in ("draft", "published"):
        errors.append(f"{cid}: status must be draft or published")
    try:
        datetime.date.fromisoformat(c.get("publishedDate", ""))
    except ValueError:
        errors.append(f"{cid}: publishedDate must be YYYY-MM-DD")
    if c.get("productReference") not in data.get("products", {}):
        errors.append(f"{cid}: unknown productReference")
    if c.get("status") == "published":
        for key in ("challengeImage", "solutionImage", "thumbnail"):
            value = c.get(key) or []
            for src in [value] if isinstance(value, str) else value:
                if not (ROOT / src.lstrip("/")).is_file():
                    errors.append(f"{cid}: image not found: {src}")
        for key in ("challengeAlt", "solutionAlt"):
            if not c.get(key):
                errors.append(f"{cid}: missing {key}")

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
