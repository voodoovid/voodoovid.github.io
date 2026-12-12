#!/usr/bin/env python3
"""Writes version.json: one short stamp per app folder (plus "home" for the Games menu and "lib").
lib/update.js on every page reads it every 15 s and reloads the page when its app's stamp changes.
Data files that the pages fetch for themselves are left out, so they never force a reload."""
import hashlib, json, subprocess
SKIP = ("version.json", "CLAUDE.md", ".github/", ".nojekyll", "flip-five/wordle.json", "flip-five-standalone.html",
        "fathom/daily/", "fathom/freeplay.json", "test-chambers/voice-todo.json", "bug-ark/version.json", "convivia/version.json")
apps = {}
for line in subprocess.check_output(["git", "ls-files", "-s"]).decode().splitlines():
    meta, path = line.split("\t", 1)
    if path.startswith(SKIP): continue
    app = path.split("/")[0] if "/" in path else "home"
    apps.setdefault(app, hashlib.sha1()).update((meta.split()[1] + " " + path + "\n").encode())
out = {"apps": {k: apps[k].hexdigest()[:10] for k in sorted(apps)}}
open("version.json", "w").write(json.dumps(out, indent=1) + "\n")
print(out)
