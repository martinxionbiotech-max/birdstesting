#!/usr/bin/env python3
"""Discover same-origin HTML routes linked from the sitemap pages.

Sitemap files are the canonical list; this second pass catches archive, tag,
pagination and utility pages that the SEO plugin omits. Query-string URLs are
not mirrored: they are filters/cart endpoints, not distinct content pages.
"""
import concurrent.futures
import html
import pathlib
import re
import urllib.parse
import urllib.request
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[1]
BASE = 'https://birdstesting.com'
UA = 'Mozilla/5.0 (compatible; birdstesting-static-export/1.0)'
EXCLUDE = ('/wp-content/', '/wp-includes/', '/wp-json', '/xmlrpc', '/wp-login',
           '/wp-admin', '/feed', '/comments/feed', '/cdn-cgi', '/cart', '/checkout',
           '/my-account', '/add-to-cart')
urls = [x.strip() for x in (ROOT / 'raw' / 'urls.txt').read_text().splitlines() if x.strip()]
known = {urlsplit(u).path for u in urls}


def key(url: str) -> str:
    path = urlsplit(url).path.strip('/')
    return 'home' if not path else path.replace('/', '__')


def norm_href(raw: str, base: str):
    value = html.unescape(raw).strip()
    if not value or value.startswith(('#', 'mailto:', 'tel:', 'javascript:', 'data:')):
        return None
    parsed = urlsplit(urllib.parse.urljoin(base, value))
    if parsed.netloc not in ('birdstesting.com', 'www.birdstesting.com'):
        return None
    path = parsed.path or '/'
    if path.startswith(EXCLUDE):
        return None
    return path


missing = set()
for path in (ROOT / 'raw' / 'html').glob('*.html'):
    page = path.read_text(errors='ignore')
    for raw in re.findall(r'<a\b[^>]*\bhref=["\']([^"\']*)', page, re.I):
        found = norm_href(raw, BASE + '/')
        if found and found not in known:
            missing.add(found)
print('initial missing', len(missing), flush=True)


def fetch(path: str):
    url = BASE + urllib.parse.quote(path, safe='/%:@')
    try:
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=60) as response:
            body = response.read()
            return path, response.status, body, response.headers.get('content-type', '')
    except Exception as exc:
        return path, 0, str(exc).encode(), ''


for round_no in range(4):
    todo = sorted(path for path in missing if path not in known)
    print('round', round_no, 'todo', len(todo), flush=True)
    if not todo:
        break
    found = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        for i, (path, code, body, ctype) in enumerate(pool.map(fetch, todo), 1):
            if code == 200 and body and 'text/html' in ctype:
                dest = ROOT / 'raw' / 'html' / f'{key(BASE + path)}.html'
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(body)
                found.append(BASE + path)
                known.add(path)
                page = body.decode('utf-8', 'ignore')
                for raw in re.findall(r'<a\b[^>]*\bhref=["\']([^"\']*)', page, re.I):
                    new_path = norm_href(raw, BASE + path)
                    if new_path and new_path not in known:
                        missing.add(new_path)
            else:
                print('not html/200', code, path, flush=True)
            if i % 50 == 0:
                print('fetched', i, '/', len(todo), flush=True)
    urls += found
    (ROOT / 'raw' / 'urls.txt').write_text('\n'.join(dict.fromkeys(urls)) + '\n')
    print('found', len(found), 'missing now', len(missing - known), flush=True)
