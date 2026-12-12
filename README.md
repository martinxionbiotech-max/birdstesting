# Bird Testing — Astro site

An Astro rebuild of the public **https://birdstesting.com/** WordPress site.
The original Kadence layout, header/navigation, footer, typography, spacing,
responsive behavior and content are preserved, but the page shell is now split
into Astro layout regions instead of rendering one raw HTML document.

## Routes

- **592 published routes**
  - 550 URLs from the three Rank Math sitemaps (`post`, `page`, `product`)
  - 42 additional root-level service, brand, company-news and pagination pages
    discovered by following same-origin links
- **10 languages**: English, French, German, Italian, Chinese, Spanish, Korean,
  Japanese, Portuguese and Russian.
- Legacy language-prefixed URLs that redirect to a translated canonical page
  stay as absolute `birdstesting.com` links; they are not duplicated.

## Architecture

```text
src/html/                 592 source documents (content source)
src/data/pages.json       route manifest
src/lib/split-page.ts     splits a document into head/header/main/footer/tail
src/layouts/PageLayout.astro
src/pages/index.astro
src/pages/[...slug].astro
public/                   mirrored CSS, JS, images and fonts
```

The source `<head>` (title, description, canonical, hreflang, Open Graph,
JSON-LD and CSS), header, footer and body scripts are retained. `PageLayout`
renders those regions around the Astro page slot; no copy is rewritten.

## Build

```bash
npm ci
npm run build
npm run verify:site

# Preview the generated static files with any static server; Astro is not required.
npx serve dist
```

`npm run verify:site` checks all 592 routes, the sitemap, required layout
regions, unchanged normalized `<main>` text, local page links and local assets.

## Cloudflare Pages

Use a Git-connected Pages project with:

| Setting | Value |
|---|---|
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js version | 22 (`.nvmrc`) |
| Environment variables | none required |

`public/_headers` adds conservative security/cache headers without a CSP, so
the original inline scripts continue to work. The build is fully static; there
are no Functions, no database and no form handler.

If the site moves to a different production hostname, update `site` in
`astro.config.mjs` and the source canonical/hreflang URLs before indexing;
otherwise the source `birdstesting.com` URLs remain authoritative.

## Static limits

- WordPress forms, WooCommerce cart/checkout, account pages and REST endpoints
  are preserved as source markup but are not reimplemented.
- No customer, order or private-draft data is included.
- Source SEO defects (for example missing descriptions or duplicate H1s) are
  preserved because this is a layout rebuild, not an editorial rewrite.
- The original image reference that lacked its extension is mapped to the
  existing `.jpg`; no image was invented.

See `docs/AUDIT.md` for coverage and source-level defects.
