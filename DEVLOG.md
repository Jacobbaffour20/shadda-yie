# Development log

What changed and why, newest first. For how the project works now, see the [README](README.md).

## 2026-12-28

### Documentation

- Replaced the default Next.js README with one about this project, and started this log.

### Hamburger menu for category filters

- Below 640px, the category buttons beside "Products" collapse into a hamburger menu. They took up two lines on a phone.
- The button shows the current category, so the active filter is visible while the menu is closed.
- The menu closes on picking a category, tapping outside or pressing Escape.
- The filter moved out of `ProductList.tsx` into its own `CategoryFilter.tsx`.
- **Checked:** lint, types, and behaviour in the browser at phone width; layout at 640px. Lint and a production build also pass from a clean install.

### Homepage

- Added the navbar, banner, product grid, category filter, colour swatches and footer.
- Product data lives in `src/data/products.ts`, separate from the components, so it can be edited or moved to a database later.
- Names and prices are placeholders. Products, categories and colours were worked out from the photos.
- The Stripe, Klarna and card logos in `public/` are not shown, because there is no checkout yet.
- **Checked:** lint, production build, and the page in the browser at desktop and phone sizes.

### Dependency updates

- Next.js 15.4.5 → 15.5.31 and React 19.1.0 → 19.1.10, to get past the React2Shell vulnerability (CVE-2025-55182).
- Stayed on Next.js 15 because 16 is a major version change.
- Refreshed the other packages within their existing version ranges.
- Next.js pins an older `postcss` with known vulnerabilities, so `pnpm-workspace.yaml` forces 8.5.23 or later within version 8.
- **Checked:** `pnpm audit` found no known vulnerabilities afterwards.

## Still to do

- Replace the placeholder names and prices.
- Build product pages, the cart and checkout.
- Confirm the rights to use the product photos, some of which show Nike and Jordan shoes.
