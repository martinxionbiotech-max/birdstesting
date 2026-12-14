# Visual redesign — Field Notes from the Lab

Change type: visual-only override layer for the existing Kadence / WooCommerce
static mirror. No source HTML, visible copy, image asset, link, href, URL or
structured data was edited.

## Direction

“Field Notes from the Lab” — a warm paper canvas, deep forest ink, a lime signal
accent drawn from the SENO logo, editorial Fraunces headlines and Manrope UI.
The aim is a specialist avian diagnostics laboratory: precise, calm and
premium, without turning the site into a generic SaaS template.

The design brief and token specification are in `docs/design-brief.md`.

## Implementation

| File | Purpose |
|---|---|
| `theme/site.css` | Complete visual system, scoped to existing Kadence/WooCommerce classes |
| `theme/theme.js` | Missing static-export interactions: mobile drawer, FAQ accordion, lazy-image fallback, header scroll state |
| `scripts/inject-theme.mjs` | Idempotent `</head>` injection + `dist/theme/` asset copy; adds `seno-theme` and `page-404` body classes |
| `package.json` | `npm run build` now runs the injector after the existing static/SEO build |

The injector adds only a font stylesheet, `site.css`, `theme.js`, and body class
names. The existing SEO remediation layer runs first; the theme layer does not
touch metadata, canonical, hreflang, JSON-LD or content.

## Build

```bash
npm run build
npm run verify:site
```

`npm run build` runs the static export, SEO remediation, sitemap/index copy and
theme injection in that order. `verify:site` passes all 592 routes; the
normalized `<main>` text remains unchanged.

## QA record

- 27 page/viewport combinations (home, product detail, product archive, article,
  blog, contact, FAQ, German home, French product) at 390, 768 and 1440px:
  `scrollWidth - innerWidth = 0` for all.
- Mobile drawer: 390×844, toggle opens/closes the existing Kadence drawer, body
  scroll locks, Escape and overlay close, trigger is 44×44.
- FAQ accordion: first panel opens and closes, `aria-expanded` updates.
- Product detail: `.woocommerce-product-gallery` computed `opacity: 1`; product
  image is visible at desktop and mobile.
- Product archive: first card aligns to the grid start; 4 columns desktop,
  1 column at 390px; sorting select has a single custom chevron.
- Home hero: desktop and mobile screenshots verified; mobile now displays the
  existing lab image instead of a large empty panel.
- Contact and FAQ page headings inserted by the SEO layer are aligned to the
  1240px measure; footer headings and links have light-on-forest contrast.
- 404 page (`/404.html` locally; Workers 404 live) renders the scoped card with
  `page-404` body class and `noindex`.

## Rollback

The pre-visual point is the commit/tag created before this layer:

```bash
git tag -l 'pre-visual-redesign*'
git reset --hard pre-visual-redesign-20261214
npm run build
```

`dist/` is generated and gitignored; rebuilding restores the previous visual
layer. The tag points at the last technical-remediation commit before any theme
files were added.
