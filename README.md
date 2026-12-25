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

The source documents in `src/html/` remain the content source. The static
export applies a post-processing remediation layer (`scripts/remediate.mjs`)
for technical SEO, structured data, hreflang, sitemap membership and static-form
notices. No source copy is rewritten; normalized `<main>` text is checked by
`verify:site` (the intentional static-form notice is excluded from that check).

## Build

```bash
npm ci
npm run build        # static export + scripts/remediate.mjs
npm run verify:site
```

The export produces 592 HTML routes and a **519-URL sitemap** containing only
the self-canonical indexable set. The remaining 73 routes are `noindex, follow`
utility and legacy-alias pages.

`npm run verify:site` checks all 592 routes, the indexable sitemap subset,
required layout regions, unchanged normalized `<main>` text, local page links
and local assets.

## Visual layer

The site keeps its Kadence markup and adds a separate visual layer:

- `theme/site.css` — palette, typography, cards, product stage, article rhythm,
  footer, mobile rules.
- `theme/theme.js` — the two interactions missing from the static export:
  mobile drawer and FAQ accordion; plus lazy-image fallback.
- `scripts/inject-theme.mjs` — idempotent head injection and asset copy, called by
  `npm run build` after the SEO remediation.
- `scripts/audit-fixes.mjs` — final idempotent audit layer: description/schema/OG
  cleanup, percent-encoding normalization, sidecars/llms rebuild and accessibility
  fixes. See `docs/remediation-2026-12-25.md`.

No content, image, link or URL is edited. See
`docs/visual-redesign.md` for the QA matrix and rollback tag.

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

- WordPress forms, WooCommerce cart/checkout and account pages are preserved as
  source markup but are not reimplemented. Comment and contact forms carry a
  read-only notice and no longer post to WordPress.
- No customer, order or private-draft data is included.
- Metadata and accessibility defects are fixed in the post-export remediation
  layer. A small set of visible source defects (placeholder citation, tracking
  parameters, certificate disclaimer/claims, typos) was corrected in `src/html/`
  and is documented in `docs/remediation-2026-12-25.md`.
- The original image reference that lacked its extension is mapped to the
  existing `.jpg`; no image was invented.
- Product JSON-LD is not emitted until a real SKU, visible price/currency and
  offer URL are supplied; the pages retain valid `ItemPage` markup.

See `docs/AUDIT.md` for the baseline audit and
`docs/remediation-2026-12.md` for the before/after remediation record.
