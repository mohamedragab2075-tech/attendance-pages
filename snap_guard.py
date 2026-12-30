#!/usr/bin/env python3
"""Strip secret fields from a hub snapshot (snap.json) before it is committed.

The hub snapshot is a public file on GitHub Pages. Rows of `clients`
(and anything else copied out of `hub_clients`) must never carry
credentials: control_key, anon_key, or any *_hash / *_token / password.

Usage:
  python3 snap_guard.py hub/snap.json          # clean in place, print what it removed
  python3 snap_guard.py hub/snap.json --check  # change nothing; exit 1 if secrets are present

Never prints a field value, only field names and counts.
"""
import json
import re
import sys

SECRET = re.compile(r"(key|hash|token|secret|pass|role)", re.I)
KEEP = {"app_key"}  # label only: stock / fingerprint / aida


def scrub(obj, removed):
    if isinstance(obj, dict):
        for k in list(obj.keys()):
            if k not in KEEP and SECRET.search(k):
                removed.append(k)
                del obj[k]
            else:
                scrub(obj[k], removed)
    elif isinstance(obj, list):
        for v in obj:
            scrub(v, removed)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    check = "--check" in sys.argv
    if len(args) != 1:
        print(__doc__)
        return 2
    path = args[0]
    with open(path, encoding="utf-8") as fh:
        raw = fh.read()
    data = json.loads(raw)
    removed = []
    scrub(data, removed)
    if removed:
        counts = {}
        for k in removed:
            counts[k] = counts.get(k, 0) + 1
        print("secret fields found:", ", ".join(f"{k} x{v}" for k, v in sorted(counts.items())))
    else:
        print("clean: no secret fields")
    if check:
        return 1 if removed else 0
    if removed:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
        print("rewritten:", path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
