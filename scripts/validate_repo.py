#!/usr/bin/env python3
"""Repo checks, run by CI (`build` job) and locally: python3 scripts/validate_repo.py
Fails on: invalid JSON in contracts/, a task packet whose key is not in the crosswalk, a bad branch name,
a committed .env/key file, or a production identifier / secret pattern anywhere in the tree."""
import csv, hashlib, json, re, sys
from pathlib import Path
PROD_REF_SHA256 = "ed2ac1eb8f28b021606233557cee4882f82074b431ce33c134ffece02861005d"  # hash of the protected production project reference; the value itself is never stored in a squad repo
root = Path(__file__).resolve().parent.parent
errors = []
for p in root.rglob("*.json"):
    if ".git" in p.parts or "node_modules" in p.parts: continue
    try: json.loads(p.read_text())
    except Exception as e: errors.append(f"invalid JSON: {p.relative_to(root)} ({e})")
rows = []
cw = root / "planning/story-crosswalk.csv"
if cw.exists():
    rows = list(csv.DictReader(cw.open()))
    keys = {r["planning_key"] for r in rows}
    branch = re.compile(r"^feat/s[1-5]/[a-z]+/[a-z0-9-]+$")
    for r in rows:
        if not branch.match(r["branch"]): errors.append(f"bad branch name for {r['planning_key']}: {r['branch']}")
        if r["branch"].split("/")[-1] != r["planning_key"].lower(): errors.append(f"branch suffix != story key for {r['planning_key']}")
    for p in (root / "tasks").rglob("*.md"):
        if re.match(r"^(STRY|N-|S[0-9])", p.stem) and p.stem not in keys: errors.append(f"packet not in crosswalk: {p.relative_to(root)}")
for p in root.rglob("*"):
    if p.is_file() and ".git" not in p.parts and "node_modules" not in p.parts and (p.name == ".env" or p.suffix in (".pem", ".key") or p.name.startswith("id_rsa")):
        errors.append(f"secret-like file committed: {p.relative_to(root)}")
BAD = [r"\b[a-z]{20}\.supabase\.co", r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}", r"sb_secret_|sk_live_|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY"]
for p in root.rglob("*"):
    if not p.is_file() or ".git" in p.parts or "node_modules" in p.parts or p.name == "validate_repo.py" or p.suffix in (".zip", ".png", ".jpg", ".xlsx", ".docx"): continue
    try: t = p.read_text(errors="ignore")
    except Exception: continue
    for rx in BAD:
        if re.search(rx, t): errors.append(f"forbidden pattern in {p.relative_to(root)}: {rx[:30]}")
    for tok in set(re.findall(r"\b[a-z]{20}\b", t)):
        if hashlib.sha256(tok.encode()).hexdigest() == PROD_REF_SHA256: errors.append(f"production project reference in {p.relative_to(root)}")
print(f"validate_repo: {len(rows)} crosswalk rows checked, {len(errors)} problem(s)")
for e in errors[:50]: print("  -", e)
sys.exit(1 if errors else 0)
