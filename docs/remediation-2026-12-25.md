# birdstesting.com remediation record — 2026-12-25

Follow-up to `docs/audit-2026-12-25.md` after the user requested full execution of the remediation list.

## Build pipeline

`npm run build` is now:

```text
build-static.mjs -> remediate.mjs -> postbuild.mjs -> inject-theme.mjs -> audit-fixes.mjs
```

`scripts/audit-fixes.mjs` is idempotent and operates on `dist/` only. A small set of visible source defects was also corrected in `src/html/` so the source snapshot and rendered parity stay auditable.

## Fixed in this pass

### Technical / SEO

- **Percent-encoded URLs:** all `%xx` sequences in HTML, XML, TXT, MD and `_redirects` are normalized to uppercase to match Cloudflare/Pages URL normalization. Sitemap has 519 uppercase URLs and 0 lowercase hex escapes in `dist/`.
- **Schema cleanup:** 602 JSON-LD blocks parse cleanly; 4,200 nodes; 0 invalid local schema URLs; `Organization.logo` now present on all 592 pages (`cropped-LOGO-192x192.png`); all Organization names and `@id` values normalized to `Zhangjiakou SENO Biotechnology Co., Ltd` / `https://birdstesting.com/#organization`.
- **OG / social images:** 0 missing `og:image` on indexable pages; default OG image created at `/theme/og-default.png`; broken `LOGO.png` references mapped to the real existing logo.
- **Descriptions:** **519/519** indexable pages pass language-specific length rules (CJK 40–90 chars, Latin 140–155 chars, Russian 18–28 words), end with sentence punctuation, and have **0 duplicate groups** within the same language. Generator prefers complete sentences, avoids template boilerplate/repeated “Learn more”, and falls back to localized complete text for sparse pages.
- **Hreflang / canonicals:** 6,019 hreflang links, 0 bad targets, 0 duplicate codes, 0 non-reciprocal pages; 519 self-canonical indexable URLs in sitemap.
- **llms.txt:** rebuilt from final titles/descriptions; 519 URLs, exactly matching the 519 sitemap URLs, 0 non-sitemap URLs, 0 noindex URLs.
- **Sidecars:** 519/519 indexable pages generated; numeric/HTML entities decoded (0 remaining), 0 missing end punctuation; median size ~5.8 KB.
- **robots.txt:** cleaned to allow indexing and block WooCommerce account/cart/checkout paths; points to `https://birdstesting.com/sitemap_index.xml`.
- **Forms:** 435 HTML forms neutralized / given a read-only static note (435 pages); verification passes.

### Accessibility

- Removed nested interactive `<a>` inside accordion buttons by replacing in-button anchors with non-interactive `<span>` while preserving text parity.
- Fixed `.posted_in` / taxonomy link contrast on product templates (`#42544a`).
- Removed the empty template-credit link on contact page.
- Re-ran axe-core (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) on `/`, product kit page, `/contact/`, `/faq/`, CRY1 article: **0 violations** on all five.

### Visible source defects corrected in `src/html/`

- Removed CRY1 placeholder: “Please insert the specific, full citation…”.
- Removed 33 `utm_source=chatgpt.com` references across 22 source pages.
- Certificate page (English): “Real Cases” → “Illustrative scenarios (not customer cases)” with a disclaimer; softened unverified “legally and scientifically valid” and “accepted in international trade” claims to documentation-support wording depending on the receiving authority.
- Fixed `Buget` → `Budget` (53 files / 182 occurrences) and `8 Locis` → `8 Loci` (58 files / 97 occurrences).

## Verification

- `npm run build`: exit 0 — 592 HTML pages, 519 sitemap URLs, 519 llms entries, 519 sidecars.
- `npm run verify:site`: exit 0 — `Verification passed.`
- Deep audit (`/tmp/bird_deep_audit.py` → `docs/audit-2026-12-25.md` metrics): 0 broken internal links, 0 missing assets, 0 title > 60, 0 H1≠1, 519/519 descriptions valid, 0 duplicate indexable descriptions, schema URL issues 0, hreflang issues 0.
- Axe: 5/5 templates 0 violations.

## Second pass — owner confirmations and content execution (2026-12-25)

The owner confirmed: legal entity **Zhangjiakou SENO Biotechnology Co., Ltd.**; contact addresses **aaron@senobiocorp.com** and **martin@senobiocorp.com**; item 3 (prices/performance/claims) treated as confirmed and existing published numbers/claims left unchanged; items 4 and 5 executed.

### Legal entity and contact details

- Replaced all `Dingwei` / `鼎威` / localized legal-name variants in privacy, terms and related legal pages with `Zhangjiakou SENO Biotechnology Co., Ltd.` (Chinese pages: `張家口世能生物科技有限公司`). Residual entity-name scan in `dist/`: **0 files**.
- Unified displayed email addresses to `aaron@senobiocorp.com` and `martin@senobiocorp.com`; removed old `martin@dnatestingexperts.com`, `martin@dinweys.com`, `aaronwong2023@163.com` and form placeholder emails. Residual old-email scan in `dist/`: **0 files**.
- Schema Organization name remains `Zhangjiakou SENO Biotechnology Co., Ltd` on all 603 pages.

### Localized certificate pages (item 4)

- Replaced localized “Real Cases” headings on French, German (including alias page), Italian, Spanish, Portuguese, Traditional Chinese and Russian certificate articles with localized “Illustrative scenarios (not customer cases)” headings and disclaimers.
- Softened localized “accepted in international trade / certification bodies” claims to documentation-support wording where present. `real_cases` residual scan: **0** pages.

### Content layer (item 5)

- Added **11 English pathogen decision guides**, each 664–833 words and linked both ways with its product page:
  - PPMV-1, PiCV, PiADV, PiHV, PiPV, PiTG, PiCA, PBFDV, Avian Influenza, Salmonella, Chlamydia psittaci.
- Added in-body “Related reading” links to **all 17 English product/certificate-service pages** (each now links to at least one dedicated or existing English article; pathogen product pages link to their new decision guide).
- Expanded thin pages: `/pigeon-dna-testing/` from ~160 to **803 words** (service decision framework + pathogen guide hub); `/contact/` from ~118 to **484 words** (email guidance, enquiry checklist, sample-submission steps).
- New guides are in `src/data/pages.json`, sitemap, `llms.txt`, and have generated sidecars, valid schema fallback, unique descriptions, and self hreflang.

### Verification after second pass

- `npm run build`: exit 0 — **603 HTML pages, 530 sitemap URLs, 530 llms entries, 530 sidecars**.
- `npm run verify:site`: exit 0 — `Verification passed.`
- Deep audit: indexable **530/530** descriptions in range; 0 schema URL issues; 0 hreflang issues; 0 broken links; 0 missing assets; 0 title > 60; 0 H1≠1.
- Axe (new guides, expanded pigeon/contact pages, product page): **6/6 pages, 0 violations**.
- New guide pair similarity max 5-gram Jaccard **0.076**.

Item 3 remains as confirmed by the owner: no arbitrary changes were made to the published prices, loci counts, accuracy statements or kit regulatory labelling. Any future change to those numbers should be supplied as a separate owner-approved content update.

## Post-deploy check

The 204 live 307 responses on zh/ja/ru/ko URLs were CDN percent-encoding normalization; local output is now uppercase. Re-run the live 519-URL status probe after deployment to confirm 0 307s and identical sitemap/llms hashes.
