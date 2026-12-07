# Cloudflare Pages deployment

The repository is ready for a Git-connected Cloudflare Pages project.

## Project settings

| Setting | Value |
|---|---|
| Repository | `martinxionbiotech-max/birdstesting` |
| Production branch | `main` |
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js version | `22` (`.nvmrc`) |
| Environment variables | none |

The build is static Astro. No Pages Functions, D1, R2, Workers, server-side
forms or commerce runtime are required.

## Local parity

Always verify with the same install mode Cloudflare uses:

```bash
rm -rf node_modules
npm ci
npm run build
npm run verify:site
```

Expected build result: **592 pages**, `sitemap-0.xml` with 592 URLs,
`sitemap-index.xml`, `sitemap_index.xml` and `robots.txt` in `dist/`.

## After the first deployment

1. Add the custom domain in Pages → Custom domains.
2. Check `https://<project>.pages.dev/` and the custom domain for
   `/`, `/de/`, one product page and one Japanese page.
3. Confirm the current source `canonical` and `hreflang` URLs are the intended
   production URLs. This repository preserves `birdstesting.com`; if the site
   moves, update `site` in `astro.config.mjs` and the canonical/hreflang values
   before submitting to Search Console.
4. Do not enable a form handler or cart backend just to make the mirrored
   WooCommerce markup transactional. That requires a separate commerce
   implementation.

## Not performed

No Cloudflare API token or Pages project access is stored in this repository.
The site is prepared for Pages, but the actual project/domain connection is a
Cloudflare dashboard operation.
