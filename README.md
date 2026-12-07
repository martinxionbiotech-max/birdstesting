# Bird Testing — static mirror

Static mirror of the public WordPress site **https://birdstesting.com/**.

This repository preserves the published page HTML, its original URL paths, the
Kadence/WordPress/WooCommerce markup, and the same-origin CSS, JavaScript,
images and fonts required to render it. It is an archival/migration copy, not a
WordPress runtime: the source site remains the authority for orders, forms,
accounts and live content.

## What is included

- Every URL in the three Rank Math sitemaps (`post`, `page`, `product`):
  **550 routes**.
- **42 additional published routes** discovered by following same-origin links
  (root-level service, brand, company-news and pagination pages): **592 routes**
  total.
- **10 published languages**: English, French, German, Italian, Chinese,
  Spanish, Korean, Japanese, Portuguese and Russian.
- Full source HTML per route, with links to mirrored pages rewritten
  root-relative and same-origin assets mirrored under `public/`. Links to legacy
  language aliases or non-mirrored endpoints remain absolute `birdstesting.com`
  URLs so they do not become local 404s.
- `canonical` and `hreflang` links remain absolute to the source domain.
- Source `robots.txt` and both `sitemap-index.xml` / `sitemap_index.xml` names.

Coverage and source-level defects are recorded in `docs/AUDIT.md`.

## Build

```bash
npm ci
npm run build
npm run preview
```

Output: `dist/`.

## Pipeline

1. `raw/urls.txt` — the union of the three public sitemaps plus the 42 extra
   root-level routes discovered by the crawler.
2. `scripts/fetch_all.py` — fetch each HTML document into `raw/html/`.
3. `scripts/crawl_missing.py` — discover linked same-origin HTML routes not in
   the sitemaps and fetch them.
4. `scripts/extract.py` — copy/rewrite HTML, download same-origin assets into
   `public/`, and write `src/data/pages.json`.
5. `src/pages/index.astro` and `src/pages/[...slug].astro` — render the mirrored
   documents at their original routes.

The raw fetch/crawl files stay in `raw/` and are not committed; the generated
`src/html/`, `public/` assets and `pages.json` are.

## Static limits

- WordPress forms, WooCommerce cart/checkout, account pages and REST endpoints
  are not reimplemented. Their source markup may remain, but the mirror has no
  server-side handler.
- The source is a separate WordPress installation. This repository does not
  contain credentials, private drafts, customer data or order data.
- If this mirror is published on another hostname, set `site` in
  `astro.config.mjs` and review `robots.txt` / canonical URLs before indexing.
