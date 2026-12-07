#!/usr/bin/env python3
"""Check local page and asset references in the built mirror.

Absolute source links are reported separately: they intentionally point to
birdstesting.com when the source URL is a legacy language alias or an endpoint
that is not part of the mirror.  A root-relative reference, by contrast, must
resolve inside dist/.
"""
from __future__ import annotations

import html
import json
import re
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
BASE = 'https://birdstesting.com'
manifest = json.loads((ROOT / 'src' / 'data' / 'pages.json').read_text())
routes = {urllib.parse.unquote(item['path']).rstrip('/') or '/' for item in manifest}
root_links = 0
local_bad = []
source_links = 0
external = 0
assets = 0
asset_bad = []

for page in DIST.rglob('index.html'):
    rel = '/' + str(page.relative_to(DIST)).replace('index.html', '')
    key = urllib.parse.unquote(rel).rstrip('/') or '/'
    text = page.read_text(errors='ignore')
    for raw in re.findall(r'<a\b[^>]*\bhref=["\']([^"\']*)', text, re.I):
        value = html.unescape(raw).strip()
        if not value or value.startswith(('#', 'mailto:', 'tel:', 'javascript:', 'data:')):
            continue
        parsed = urllib.parse.urlsplit(value)
        if parsed.netloc and parsed.netloc not in ('birdstesting.com', 'www.birdstesting.com'):
            external += 1
            continue
        if parsed.netloc:
            source_links += 1
            continue
        if not value.startswith('/'):
            # Relative links are rare in the source; resolve against the page.
            parsed = urllib.parse.urlsplit(urllib.parse.urljoin(BASE + rel, value))
        path = urllib.parse.unquote(parsed.path or '/')
        if path.startswith(('/wp-content/', '/wp-includes/')):
            target = DIST / path.lstrip('/')
            assets += 1
            if not target.is_file():
                asset_bad.append((key, value))
            continue
        root_links += 1
        target_key = path.rstrip('/') or '/'
        if target_key not in routes:
            # A root-relative server endpoint or source-only route.
            if path.startswith(('/wp-', '/cdn-cgi/', '/feed', '/comments/', '/cart', '/checkout', '/my-account', '/add-to-cart')):
                continue
            local_bad.append((key, value, target_key))

for page in DIST.rglob('index.html'):
    text = page.read_text(errors='ignore')
    for raw in re.findall(r'\b(?:src|data-src|data-lazy-src|poster)=["\']([^"\']+)', text, re.I):
        value = html.unescape(raw).strip()
        if not value or value.startswith(('data:', 'blob:', '#')):
            continue
        parsed = urllib.parse.urlsplit(value)
        if parsed.netloc and parsed.netloc not in ('birdstesting.com', 'www.birdstesting.com'):
            continue
        path = urllib.parse.unquote(parsed.path)
        if not path.startswith(('/wp-content/', '/wp-includes/')):
            continue
        assets += 1
        if not (DIST / path.lstrip('/')).is_file():
            asset_bad.append((str(page.relative_to(DIST)), value))

print(json.dumps({
    'pages': len(manifest),
    'root_relative_page_links': root_links,
    'local_bad': len(local_bad),
    'absolute_source_links': source_links,
    'external_links': external,
    'asset_refs': assets,
    'asset_bad': len(asset_bad),
    'local_bad_samples': local_bad[:15],
    'asset_bad_samples': asset_bad[:8],
}, ensure_ascii=False, indent=2))
