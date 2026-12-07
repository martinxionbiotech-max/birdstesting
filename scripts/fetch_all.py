#!/usr/bin/env python3
"""Fetch every HTML URL listed in raw/urls.txt and save the exact body."""
import concurrent.futures
import pathlib
import urllib.parse
import urllib.request
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[1]
BASE = 'https://birdstesting.com'
UA = 'Mozilla/5.0 (compatible; birdstesting-static-export/1.0)'
urls = [x.strip() for x in (ROOT / 'raw' / 'urls.txt').read_text().splitlines() if x.strip()]
(ROOT / 'raw' / 'html').mkdir(parents=True, exist_ok=True)


def key(url: str) -> str:
    path = urlsplit(url).path.strip('/')
    return 'home' if not path else path.replace('/', '__')


def fetch(url: str):
    out = ROOT / 'raw' / 'html' / (key(url) + '.html')
    if out.exists() and out.stat().st_size > 500:
        return url, 200, out.stat().st_size, 'cached'
    try:
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=90) as response:
            body = response.read()
            out.write_bytes(body)
            return url, response.status, len(body), response.headers.get('content-type', '')
    except Exception as exc:
        return url, 0, 0, str(exc)


rows = []
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    for i, row in enumerate(pool.map(fetch, urls), 1):
        rows.append(row)
        if i % 50 == 0 or i == len(urls):
            print(i, '/', len(urls), row[1], row[2], flush=True)
with (ROOT / 'raw' / 'fetch.tsv').open('w') as fh:
    fh.write('url\tstatus\tsize\ttype\n')
    for url, status, size, ctype in rows:
        fh.write(f'{url}\t{status}\t{size}\t{ctype}\n')
print('done', sum(1 for row in rows if row[1] == 200), '200 of', len(rows))
print('failed:', [(url, status, ctype) for url, status, size, ctype in rows if status != 200][:20])
