#!/usr/bin/env python3
"""Crawl https://www.ease.biz (read-only) and save every same-site image into site/images/,
keeping its path (e.g. /images/client/client1.jpg -> site/images/client/client1.jpg).
Run by .github/workflows/fetch-images.yml. Standard library only."""
import html.parser, os, re, sys, urllib.parse, urllib.request

BASE = "https://www.ease.biz"
HOST = {"www.ease.biz", "ease.biz"}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
IMG = re.compile(r"\.(jpe?g|png|gif|webp|svg|ico|avif|bmp)$", re.I)
UA = {"User-Agent": "Mozilla/5.0 (EaseBiz image backup)"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.headers.get("Content-Type", ""), r.read()


class P(html.parser.HTMLParser):
    def __init__(s):
        super().__init__(); s.urls = []
    def handle_starttag(s, tag, attrs):
        a = dict(attrs)
        for k in ("src", "data-src", "data-bg", "href", "content", "poster"):
            if a.get(k): s.urls.append(a[k])
        for k in ("srcset", "data-srcset"):
            if a.get(k): s.urls += [x.strip().split(" ")[0] for x in a[k].split(",")]


def same(u):
    return urllib.parse.urlparse(u).netloc in HOST


pages, queue, images, css = set(), ["/"], set(), set()
while queue and len(pages) < 200:
    p = queue.pop(0)
    if p in pages: continue
    pages.add(p)
    try:
        ct, body = get(BASE + p)
    except Exception as e:
        print("skip page", p, e); continue
    if "html" not in ct: continue
    t = body.decode("utf-8", "replace"); base = BASE + p
    parser = P(); parser.feed(t)
    found = parser.urls + re.findall(r"url\(['\"]?([^'\")]+)", t) + re.findall(r"[\"']([^\"'\s]+\.(?:jpe?g|png|gif|webp|svg))[\"']", t, re.I)
    for u in found:
        full = urllib.parse.urljoin(base, u.strip())
        if not same(full): continue
        path = urllib.parse.unquote(urllib.parse.urlparse(full).path)
        if IMG.search(path): images.add(path)
        elif path.endswith(".css"): css.add(full)
        elif re.search(r"(\.html?|\.php|/)$", path) and path not in pages: queue.append(path)
for c in css:
    try:
        _, b = get(c)
        for u in re.findall(r"url\(['\"]?([^'\")]+)", b.decode("utf-8", "replace")):
            full = urllib.parse.urljoin(c, u)
            if same(full):
                path = urllib.parse.unquote(urllib.parse.urlparse(full).path)
                if IMG.search(path): images.add(path)
    except Exception as e:
        print("skip css", c, e)

ok = missing = 0
for path in sorted(images):
    dest = os.path.normpath(os.path.join(OUT, path.lstrip("/")))
    if not dest.startswith(os.path.normpath(OUT)): continue
    if os.path.exists(dest): ok += 1; continue
    try:
        _, data = get(BASE + urllib.parse.quote(path))
    except Exception as e:
        print("missing on server:", path, e); missing += 1; continue
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, "wb").write(data); ok += 1
print(f"pages crawled: {len(pages)} | images saved: {ok} | missing on server: {missing}")
sys.exit(0)
