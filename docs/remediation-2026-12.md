# Bird Testing — technical remediation (December 2026)

Scope: the existing 592-route static mirror of `birdstesting.com` (10 languages).
The source documents in `src/html/` were not rewritten. All changes are applied
after the static export by `scripts/remediate.mjs`, so the mirror remains
auditable and can be rolled back to the pre-remediation tag.

## Before / after

| Check | Before | After |
|---|---:|---:|
| Routes exported | 592 | 592 |
| Sitemap URLs | 592 (included noindex / alias URLs) | **519** (exact indexable set) |
| Indexable URLs | — | **519** |
| `noindex` URLs | — | **73** (cart, checkout, account, aliases, pagination, thank-you) |
| Titles over 60 characters | 332 | **0** |
| Pages with an empty description | 20 | **0** |
| Indexable descriptions outside the language range | 541 | **0** (13 noindex utility pages remain outside; not in sitemap) |
| Pages with H1 count ≠ 1 | 81 (61 with none, 20 with several) | **0** |
| Same-language duplicate titles | 40 groups | **0** |
| Same-language duplicate descriptions | 40 groups | **0** |
| Missing canonical | 30 | **0** |
| Canonical pointing elsewhere | 26 | **26**, all intentionally `noindex` aliases |
| Broken internal links | 2,078 | **0** |
| Broken asset references | — | **0** (all local asset references resolve) |
| hreflang alternates | 20 per page, including dead targets | **6,019** |
| hreflang targets that do not exist | present | **0** |
| Missing reciprocal hreflang | present | **0** |
| JSON-LD blocks that do not parse | 14 | **0** |
| Product JSON-LD nodes | 383 template nodes with placeholder / conflicting data | **0** |
| Fake ratings / prices / brands | present | **0** |
| `llms.txt` | absent | present, 519 page entries |
| Markdown sidecars | absent | **519** |
| Sitemap `lastmod` | absent | **519 / 519 URLs** |
| Nested duplicate `<main>` | 204 pages | **0** (one main landmark on every page) |
| CSS `litespeed/css/undefined` | present | **0** |
| 404 page | one-line fallback | 1.3 KB navigable page with `noindex, follow` |
| Static form notices | none | **405 pages** carry a read-only notice before preserved forms |

## What changed

1. **Indexable set and sitemap** — the sitemap now contains exactly the 519
   self-canonical, indexable pages. Cart, checkout, account, legacy alias,
   pagination and thank-you pages are `noindex, follow`; 437 legacy/alias paths
   are written to `_redirects`.
2. **Metadata** — titles and descriptions are normalized per language. Titles
   are limited to 60 characters; descriptions use language-specific length
   ranges. The first localized H1 is used as the title base where available, so
   translated product pages no longer reuse the English product title.
3. **Headings and landmarks** — pages with no H1 get one; extra H1s are
   converted to H2. The duplicated `#inner-wrap` / `#main` `<main>` nesting is
   reduced to one main landmark, with `#main` retained as a div so existing CSS
   selectors continue to work.
4. **hreflang** — short language codes are removed; every alternate is resolved
   against the actual route manifest; non-reciprocal pairs are dropped. The
   result is 6,019 alternates with no dead target and no missing return link.
5. **Structured data** — all 383 template Product nodes, placeholder brands,
   conflicting prices, fake ratings and unresolved certificate claims were
   removed. The remaining graph is Organization / WebSite / WebPage /
   BreadcrumbList / BlogPosting / ItemPage / FAQPage, with zero JSON parse errors.
   Product rich-result markup should only be re-added when a real SKU, visible
   price and verifiable offer or review data are available.
6. **Links and assets** — same-origin links are normalized to the actual routes;
   dead links and dead asset references are zero. The only unreachable pages
   are the 26 intentional `noindex` aliases; there are no unreachable indexable
   pages.
7. **AI discovery** — `llms.txt` and 519 markdown sidecars are generated from the
   final titles, descriptions and visible text; sitemap `lastmod` is set for
   every URL.
8. **Static UX** — preserved comment and contact forms now carry a visible
   read-only notice and no longer submit to the WordPress endpoint. The 404 page
   links back to the main sections.

## Remaining owner decisions

- **TechArticle / editorial stance**: neither is present. Adding either would
  require an editorial position from the site owner; the remediation does not
  invent author, review or opinion content.
- **Product rich results**: Product JSON-LD is intentionally zero. Re-add it only
  with a real SKU, price/currency, availability and offer URL. ItemPage remains
  valid without those fields.
- **Company-news similarity**: 18 English post pairs exceed 0.50 Jaccard
  similarity, but they cover different events and have no pair above 0.80;
  no page or product pair is above 0.50. Canonicalisation was not applied
  because these are distinct articles.
- **Certification / accuracy claims**: ISO 9001/13485 and accuracy statements
  remain visible source copy; no certificate numbers or independent evidence
  were invented.
- **Redirect support**: `_redirects` is consumed by Cloudflare Pages. If the site
  is moved to a Workers-only deployment, equivalent redirect rules must be
  configured at the edge.
- **13 non-indexable utility pages** still have descriptions outside the
  language range (cart/account controls). They are `noindex` and excluded from
  the sitemap, so they do not affect search metadata.

## Verification

```bash
npm run build
npm run verify:site
```

`verify:site` checks route coverage, language, required layout regions, main-text
parity (excluding the intentional static-form notices), canonical/robots rules,
sitemap membership, local links and local assets.
