#!/usr/bin/env python3
"""EaseBiz website build. Python standard library only (runs on Cloudflare Pages).

    python3 build.py site staging   -> easebizhr.in test build into ./public
    python3 build.py site prod      -> www.ease.biz build into ./public
    python3 build.py jobs staging   -> job board test build into ./public
    python3 build.py jobs prod      -> jobs.ease.biz build into ./public

On Cloudflare Pages, leave the arguments out and set the environment variables
EB_SITE (site | jobs) and EB_ENV (staging | prod) instead.

You edit the files in ./site and ./jobs directly. This script only:
  - staging: adds the orange TEST SITE bar, noindex tags, a block-all robots.txt and
    an X-Robots-Tag header, and loads /images/ from www.ease.biz (not in this repo yet)
  - prod: writes an open robots.txt and a sitemap.xml
"""
import datetime, os, re, shutil, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
SITE = args[0] if len(args) > 0 else os.environ.get("EB_SITE", "site")
ENV = args[1] if len(args) > 1 else os.environ.get("EB_ENV", "staging")
assert SITE in ("site", "jobs") and ENV in ("staging", "prod"), "usage: build.py [site|jobs] [staging|prod]"
STAGING = ENV == "staging"
SRC, OUT = os.path.join(ROOT, SITE), os.path.join(ROOT, "public")
BASE = "https://www.ease.biz" if SITE == "site" else "https://jobs.ease.biz"
BAR = {"site": "TEST SITE: not the live EaseBiz website.", "jobs": "TEST SITE: sample jobs only."}[SITE]

if os.path.exists(OUT):
    shutil.rmtree(OUT)
shutil.copytree(SRC, OUT)

pages = []
for root, _, files in os.walk(OUT):
    for f in files:
        if not f.endswith(".html"):
            continue
        p = os.path.join(root, f)
        rel = "/" + os.path.relpath(p, OUT).replace(os.sep, "/")
        if f == "index.html":
            rel = rel[: -len("index.html")]
        t = open(p, encoding="utf-8").read()
        if STAGING:
            t = t.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow">\n<meta name="viewport"', 1)
            t = re.sub(r"(<body[^>]*>)", r'\1\n<div class="test-bar">%s</div>' % BAR, t, count=1)
            # images not yet in the repo load from the old site
            t = re.sub(r'(src="|url\()/images/([^")]+)',
                       lambda m: m.group(0) if os.path.exists(os.path.join(SRC, "images", m.group(2))) else m.group(1) + "https://www.ease.biz/images/" + m.group(2), t)
        if f != "404.html" and 'name="robots" content="noindex' not in open(os.path.join(SRC, os.path.relpath(p, OUT)), encoding="utf-8").read():
            pages.append(rel)
        open(p, "w", encoding="utf-8").write(t)

headers = open(os.path.join(ROOT, "config", "_headers"), encoding="utf-8").read()
if STAGING:
    headers = headers.replace("/*\n", "/*\n  X-Robots-Tag: noindex, nofollow\n", 1)
    robots = "User-agent: *\nDisallow: /\n"
else:
    robots = "User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n" % BASE
    today = datetime.date.today().isoformat()
    urls = "".join("  <url><loc>%s%s</loc><lastmod>%s</lastmod></url>\n" % (BASE, u, today) for u in sorted(pages))
    open(os.path.join(OUT, "sitemap.xml"), "w", encoding="utf-8").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % urls)
open(os.path.join(OUT, "_headers"), "w", encoding="utf-8").write(headers)
open(os.path.join(OUT, "robots.txt"), "w", encoding="utf-8").write(robots)
if SITE == "site":
    shutil.copy2(os.path.join(ROOT, "config", "_redirects"), os.path.join(OUT, "_redirects"))
print("built %s (%s): %d pages -> public/" % (SITE, ENV, len(pages)))
