# SENO visual direction — “Field Notes from the Lab”

## Objective

Give the existing birdstesting.com mirror a more premium, contemporary and
trustworthy visual layer **without changing a single word, image, link, URL or
content block**. This is a CSS/visual override only. The source HTML in
`src/html/` and the post-export SEO remediation remain untouched.

## Brand feeling

A research field notebook crossed with a modern diagnostics brand:

- quiet, precise, laboratory-grade confidence;
- warm paper rather than sterile white;
- deep forest green rather than generic corporate blue;
- a small lime “signal” accent that echoes the SENO logo;
- editorial serif headlines, clean sans body text;
- generous negative space, hairline rules and restrained rounding.

The result should feel like a specialist avian genetics lab, not a generic
WooCommerce template.

## Design tokens

Use these values (and map the Kadence `--global-palette*` variables to them so
existing WordPress block colours harmonise):

```css
--ink:        #12211a;
--forest:     #173b2d;
--pine:       #245844;
--leaf:       #75b94f;
--signal:     #b8d96e;
--amber:      #c98d4b;
--paper:      #f6f2e8;
--shell:      #fffdf8;
--mist:       #e9e2d3;
--line:       #d8cfbd;
--muted:      #5e7066;
--radius-sm:  10px;
--radius:     20px;
--radius-lg:  30px;
--shadow:     0 18px 50px rgba(23, 59, 45, .09);
--wrap:       1240px;
--font-display: "Fraunces", Georgia, "Noto Serif", serif;
--font-body:    "Manrope", system-ui, -apple-system, "Noto Sans", sans-serif;
```

Typography: `Fraunces` for display headings (400–600, optical size), `Manrope`
for body/UI (400–700). System fallbacks are mandatory.

## Page-level direction

### Header
- Compact sticky header (about 78–86px desktop), warm translucent paper with
  backdrop blur and a hairline bottom border.
- Logo remains the existing image; do not crop or replace it. Keep it around
  42–48px tall.
- Navigation: precise sans, small caps not required; strong hover/current-state
  underline in lime/forest. Keep the existing menu items and order.
- Mobile: keep the existing Kadence drawer; make the trigger 44×44, clean and
  aligned to the logo. Do not create new links.

### Home hero
- Target the first `.home .entry-content > .kb-row-layout-wrap` only.
- Turn it into a warm editorial hero: soft radial paper wash, fine grid or
  contour lines, generous padding. Do not add new text nodes.
- H1: Fraunces, large, tight leading, deep ink. Keep existing copy intact.
- Eyebrow/paragraph: smaller, muted, with a short lime rule above or beside it.
- Existing CTA: forest pill with lime arrow/hover, not the current square grey
  button. Keep its existing label and href.
- Hero image: rounded 28px, hairline border, deep soft shadow and a subtle
  offset frame/ring via pseudo-elements. Do not replace the image.

### Home content sections
- Alternate paper / shell backgrounds with generous vertical rhythm.
- Section headings: Fraunces, with a small uppercase kicker if one exists.
- Convert the home’s 3-column image/text blocks into restrained cards or
  editorial columns; preserve the current DOM and reading order.
- Existing full-width green band: deep forest with a subtle lime glow; cream
  text; rounded CTA.
- Existing institution/logo rows: quiet, evenly spaced, subtle hover lift.

### Product archive
- Page title band: paper with a fine rule, not a flat grey slab.
- Use existing `ul.products li.product` DOM. White/shell cards, 1:1 or 4:3
  image well on mist background, soft border and hover lift.
- Product title: sans semibold, 1.05–1.2rem, no clipping.
- Product excerpt and price: muted; CTA: forest pill with arrow, full-width on
  small cards where appropriate.
- Fix WooCommerce clearfix pseudo-elements and percentage widths so the grid
  aligns to its first column. Keep 3–4 columns desktop, 2 tablet, 1–2 mobile.
- Sorting/result count: compact, aligned to the grid baseline.

### Product detail
- **Critical:** `.woocommerce-product-gallery { opacity: 1 !important; }` —
  the static mirror never runs WooCommerce’s inline-opacity fix.
- Two-column product stage: warm image panel on the left, summary on the right.
- Product title: Fraunces, 2.2–3rem. Categories/brand: small uppercase meta.
- Price/short description: clear, readable; tabs become a refined underline bar;
  description and related products use the same card language.
- Keep breadcrumb and all existing content.
- Ensure product image, thumbnails and related images are visible at all widths.

### Blog / article
- Blog archive: card grid with 16:9 image wells, category/date meta, serif
  headline, short excerpt and a quiet “read” link. Use existing loop markup.
- Single post: paper article sheet, max 760–800px measure; large serif title,
  clear byline/date, comfortable 1.7–1.85 body line-height, styled links,
  blockquotes with forest/lime rule.
- Feature image: rounded, capped height (about 460px), object-fit cover/contain
  as appropriate; prevent small logos from being blown up to full width.
- Inline figures capped; captions small and muted.

### Contact / FAQ
- Contact: warm hero, profile card with portrait and copy, then 3–4 info cards
  with forest icon circles; forms/notices visually integrated.
- FAQ: accordion rows as paper cards with hairline dividers, clear open state,
  generous tap targets.

### Footer
- Deep forest footer, cream text, lime section labels, thin dividers. Existing
  logo may be inverted with CSS filter if it is dark-on-transparent. Keep all
  existing footer links and copyright.

### 404 and utilities
- The generated 404 should get a `.page-404` body class via the injector and a
  scoped editorial layout. Keep `noindex`.
- Style `.static-form-note` as a quiet amber/paper notice, not a red error.
- Restyle `.trp-floater-ls` as a small compact paper pill. Do not hide the only
  language switcher.

## Hard constraints

- **No changes to HTML content, text, images, links, hrefs, alt text or URLs.**
- Do not introduce new visible copy or new CTAs. Decorative pseudo-elements only
  (rules, rings, gradients) — no `content:"..."` that adds copy.
- Do not hide body copy with `display:none`, `visibility:hidden` or opacity.
- Do not change `position`/`display` of content in a way that removes it from
  the flow; layout fixes are allowed where required for grids.
- Use `!important` only for palette variables and unavoidable WordPress
  specificity fixes (WooCommerce clearfix, gallery opacity).
- All interactive states need visible focus styles.
- No horizontal overflow at 1440, 1024, 768 or 390px.
- Mobile menu drawer and accordion must remain usable.
- No external JS libraries. A tiny `theme.js` may only fix missing menu
  behaviour and lazy-image promotion; no analytics, no new links.

## Deliverable

`theme/site.css` — one complete, commented stylesheet, roughly 700–1000 lines,
scoped to the classes in the existing Kadence/WooCommerce markup. Do not edit
`dist/` or `src/`; the post-build injector will add the stylesheet to every
page.
