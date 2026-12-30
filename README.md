# attendance-pages
Pages for the attendance desktop app (single-file HTML).

## hub/snap.json

The hub snapshot is a **public** file on GitHub Pages. It must never contain
credentials from `hub_clients`: no `control_key`, no `anon_key`, no `*_hash`,
no `*_token`, no passwords.

Before committing a snapshot, run:

    python3 snap_guard.py hub/snap.json --check   # exit 1 = secrets present
    python3 snap_guard.py hub/snap.json           # strip them in place

The guard removes any field whose name looks secret (keeping `app_key`, which
is only the label stock / fingerprint / aida) and never prints a value.
