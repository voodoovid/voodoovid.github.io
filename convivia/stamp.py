#!/usr/bin/env python3
"""Run after any change to convivia/: gives every page a new build stamp.
Open pages check version.json every 15 s and reload when its stamp differs from theirs."""
import glob, json, os, re, time
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S = time.strftime("%Y%m%d%H%M%S", time.gmtime())
for f in glob.glob("*.html"):
    t = open(f).read()
    t = re.sub(r'<meta name="build" content="[^"]*">\n', "", t)
    t = t.replace('<meta charset="utf-8">\n', f'<meta charset="utf-8">\n<meta name="build" content="{S}">\n', 1)
    t = re.sub(r'href="site\.css(\?v=[^"]*)?"', f'href="site.css?v={S}"', t)
    t = re.sub(r'src="site\.js(\?v=[^"]*)?"', f'src="site.js?v={S}"', t)
    open(f, "w").write(t)
json.dump({"build": S}, open("version.json", "w"))
print("build", S)
