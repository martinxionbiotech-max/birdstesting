# Source snapshot

**Source:** https://birdstesting.com/  
**Platform:** WordPress 7.1.5, Kadence theme, WooCommerce, TranslatePress  
**Snapshot started:** 2026-12-07 (CST)

## Source discovery

The public Rank Math sitemap index lists three child sitemaps:

| Sitemap | URLs |
|---|---:|
| `post-sitemap.xml` | 210 |
| `page-sitemap.xml` | 170 |
| `product-sitemap.xml` | 180 |
| **Unique union** | **550** |

The 550 sitemap URLs are evenly distributed across ten published languages:
`en`, `fr`, `de`, `it`, `zh`, `es`, `ko`, `ja`, `pt`, `ru` — 55 per language.

The sitemap does not include every published route. The crawl found 42 usable
root-level service, brand, company-news and pagination pages that are not in the
three sitemaps; these were added to the mirror. Language-prefixed legacy slugs
that redirect to a translated canonical URL remain absolute links to the source
site rather than duplicate pages. Query-string cart/filter URLs are excluded.

**Final mirror:** 592 HTML routes.

## Credentials

The source WordPress REST API was reachable publicly. No application password,
cookie, customer record or order record is written to this repository. The
export uses only the public published HTML and public same-origin assets.

## Static limits

- WooCommerce cart, checkout, account and payment flows are not reimplemented.
- Contact and quote forms retain source markup; the mirror has no form handler.
- WordPress REST, XML-RPC and admin endpoints are not mirrored.
- Canonical and hreflang links remain absolute to `birdstesting.com` so the
  archive does not claim a new canonical host.
