"""
Gives the service worker a new VERSION on every build, so installed phones fetch the update.
Run by Netlify (see netlify.toml); uses the commit id when Netlify provides it.
"""
import os
import re
import time

SW = os.path.join(os.path.dirname(__file__), "..", "mobile", "sw.js")

commit = (os.environ.get("COMMIT_REF") or "")[:7]
version = "fa-" + time.strftime("%Y%m%d-%H%M%S") + (f"-{commit}" if commit else "")

with open(SW, encoding="utf-8") as f:
    src = f.read()
new, n = re.subn(r'const VERSION = "[^"]*";', f'const VERSION = "{version}";', src)
if n != 1:
    raise SystemExit("VERSION line not found in mobile/sw.js")
with open(SW, "w", encoding="utf-8", newline="\n") as f:
    f.write(new)
print("service worker version:", version)
