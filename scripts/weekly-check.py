"""Weekly check for daniel-lu.com. No LLM, no API keys, no cost.

  - every link on the site resolves, internal and external
  - the live site answers over HTTPS with a valid certificate
  - each page still has its title, description and canonical link
  - the sitemap lists every page, and no page is missing from it

Writes weekly-report.md and exits 1 if anything failed.
"""
import re
import ssl
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://daniel-lu.com"
AGENT = {"user-agent": "daniel-lu.com weekly check"}
lines, failed = [], False


def say(mark, text):
    lines.append(f"- {mark} {text}")


def fetch(url, method="HEAD"):
    req = urllib.request.Request(url, headers=AGENT, method=method)
    return urllib.request.urlopen(req, timeout=25)


pages = sorted(p for p in ROOT.glob("*.html"))
text = {p.name: p.read_text() for p in pages}

lines.append("## Pages")
for name, body in text.items():
    missing = [what for what, pattern in (
        ("title", r"<title>[^<]+</title>"),
        ("description", r'name="description" content="[^"]+"'),
        ("canonical", r'rel="canonical"'),
    ) if not re.search(pattern, body)]
    say("ok" if not missing else "MISSING", f"{name}{'' if not missing else ': ' + ', '.join(missing)}")
    if missing:
        failed = True

lines.append("\n## Links")
internal = set()
external = set()
for name, body in text.items():
    for href in re.findall(r'<a [^>]*href="([^"]+)"', body):   # <a> only: a preconnect host has no page
        if href.startswith("http"):
            external.add(href)
        elif not href.startswith(("mailto:", "#")):
            internal.add(href.split("#")[0])

for href in sorted(internal):
    if not (ROOT / href).exists():
        say("BROKEN", f"internal link {href}")
        failed = True
say("ok", f"{len(internal)} internal links point at files that exist")

dead = []
for url in sorted(external):
    try:
        fetch(url)
    except urllib.error.HTTPError as e:
        if e.code not in (403, 405, 429):
            dead.append(f"{url} ({e.code})")
    except Exception as e:
        dead.append(f"{url} ({e})")
for d in dead:
    say("DEAD", d)
    failed = True
say("ok", f"{len(external) - len(dead)} of {len(external)} external links answer")

lines.append("\n## Live site")
try:
    r = fetch(SITE + "/", method="GET")
    body = r.read().decode(errors="replace")
    say("ok" if r.status == 200 else "DOWN", f"{SITE} answered {r.status} over HTTPS")
    if "Daniel" not in body:
        say("CHANGED", "the home page does not mention Daniel, so something else may be serving the domain")
        failed = True
except ssl.SSLError as e:
    say("DOWN", f"certificate problem: {e}")
    failed = True
except Exception as e:
    say("DOWN", f"{SITE}: {e}")
    failed = True

lines.append("\n## Sitemap")
sitemap = (ROOT / "sitemap.xml").read_text() if (ROOT / "sitemap.xml").exists() else ""
listed = set(re.findall(r"<loc>([^<]+)</loc>", sitemap))
for name in text:
    url = SITE + "/" + ("" if name == "index.html" else name)
    if url not in listed:
        say("MISSING", f"{name} is not in the sitemap")
        failed = True
say("ok", f"{len(listed)} pages listed")

report = "# Weekly check\n\n" + "\n".join(lines) + "\n"
(ROOT / "weekly-report.md").write_text(report)
print(report)
sys.exit(1 if failed else 0)
