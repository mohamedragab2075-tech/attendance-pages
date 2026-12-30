#!/usr/bin/env python3
"""Strip secret fields from a hub snapshot (snap.json) before it is committed.

The hub snapshot is a public file on GitHub Pages. Nothing from `hub_clients`
may travel in it: `control_key` is the key that mints activation codes on a
client's server, and `*_hash` / `*_token` / passwords are just as bad.

Usage:
  python3 snap_guard.py hub/snap.json          # clean in place, print what it removed
  python3 snap_guard.py hub/snap.json --check  # change nothing; exit 1 if secrets are present

Rules:
  * any field named like a secret (hash / token / secret / pass / role) is removed
    everywhere in the file, except `app_key`, which is only a label
    (stock / fingerprint / aida);
  * `control_key` and `anon_key` are removed from every row of a `clients` table.

An `anonKey` that sits inside a rendered project body is left alone: a publishable
anon key is public by design (it ships inside the apps themselves), so removing it
would only break that card.

Never prints a field value, only field names and counts.
"""
import json
import re
import sys

SECRET = re.compile(r"(hash|token|secret|pass|role)", re.I)
KEEP = {"app_key"}                     # label only: stock / fingerprint / aida
CLIENT_SECRET = {"control_key", "anon_key"}


def scrub(obj, removed, in_clients=False):
    if isinstance(obj, dict):
        for k in list(obj.keys()):
            if k in CLIENT_SECRET and in_clients:
                removed.append(k)
                del obj[k]
            elif k not in KEEP and SECRET.search(k):
                removed.append(k)
                del obj[k]
            else:
                scrub(obj[k], removed, False)
    elif isinstance(obj, list):
        for v in obj:
            scrub(v, removed, in_clients)


def walk_tables(data, removed):
    tables = data.get("tables") if isinstance(data, dict) else None
    if isinstance(tables, dict):
        for name, rows in tables.items():
            if isinstance(rows, list):
                scrub(rows, removed, name == "clients")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    check = "--check" in sys.argv
    if len(args) != 1:
        print(__doc__)
        return 2
    path = args[0]
    with open(path, encoding="utf-8") as fh:
        data = json.loads(fh.read())
    removed = []
    walk_tables(data, removed)
    scrub(data.get("man_raw"), removed)
    scrub(data.get("man"), removed)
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
