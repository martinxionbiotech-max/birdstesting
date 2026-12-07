# Mirror audit

**Build:** 592 HTML pages; `@astrojs/sitemap` emits **592 URLs**.  
**Languages:** 10 — English, French, German, Italian, Chinese, Spanish,
Korean, Japanese, Portuguese, Russian.  
**Source:** WordPress 7.1.5 / Kadence / WooCommerce / TranslatePress.

## Coverage

| Item | Count |
|---|---:|
| URLs in the three source sitemaps | 550 |
| Extra root-level routes found by link crawl | 42 |
| **Mirrored HTML routes** | **592** |
| Same-origin assets mirrored | 628 |
| Missing source pages | 0 |
| Failed source assets | 0 |

The 42 extra routes include root-level service pages, brand archives,
company-news and pagination pages that Rank Math does not list. Language-prefixed
legacy slugs that redirect to a translated canonical page are kept as absolute
`birdstesting.com` links rather than duplicated.

## Local integrity

- Root-relative page links: **27,423**
- Broken local page links: **0**
- Asset references checked: **22,375**
- Missing local assets: **0**
- Pages with source `<form>` markup: **435** — preserved visually; no handler is
  implemented in the static mirror.
- External links: 307 across 21 domains.

## Source defects preserved

These belong to the source WordPress content; the mirror does not rewrite its
editorial choices:

- 332 page titles exceed 60 characters.
- 20 pages have no meta description.
- 81 pages do not have exactly one H1 (61 have no H1).
- Some product/cart pages share titles and descriptions by design of the
  WooCommerce templates.
- Source canonical/hreflang tags remain absolute to `birdstesting.com`.

One source image URL was published without its extension; the actual uploaded
file is the `.jpg`, so the extractor maps that one reference to the existing
asset. No image was invented.

## Render checks

Checked in a real browser at 1280 px and 390 px:

- `/`, `/de/pbfdv-kit/`, `/ja/鳥のdna鑑定書とは何か？/` load with header/footer,
  one H1, CSS and images.
- Broken images: **0** on checked pages.
- Horizontal overflow: **0** at 390 px.
- `robots.txt`, `sitemap-index.xml`, `sitemap_index.xml`, CSS, JS and media all
  return 200 from the local preview.
