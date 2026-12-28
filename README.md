# Shadda Yie

An online clothing store, built with Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS 4.

For what changed and why, see the [development log](DEVLOG.md).

## Status

The homepage works. There are no product pages, cart or checkout yet, and **product names and prices are placeholders**.

## Running it

Run these from the folder that contains `package.json`:

```bash
npx pnpm@10 install   # first time, or after dependencies change
npm run dev           # development server at http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Makes a production build |
| `npm run start` | Serves the production build |
| `npm run lint` | Checks the code with ESLint |

Stop the development server before running a build, because both write to `.next`.

Install packages with pnpm, not npm: the versions are locked in `pnpm-lock.yaml`.

## Where things are

| Path | Purpose |
| --- | --- |
| `src/app/layout.tsx` | Page shell: fonts, browser title, navbar and footer |
| `src/app/page.tsx` | Homepage: banner and product list |
| `src/app/globals.css` | Tailwind setup and brand colours (`brand`, `brand-dark`, `ink`) |
| `src/components/Navbar.tsx` | Top bar that stays in view |
| `src/components/ProductList.tsx` | Product grid; holds the selected category |
| `src/components/CategoryFilter.tsx` | Category buttons; a hamburger menu below 640px |
| `src/components/ProductCard.tsx` | One product: photo, price and colour swatches |
| `src/components/Footer.tsx` | Footer |
| `src/data/products.ts` | All product data |
| `public/products/` | Product photos |
| `pnpm-workspace.yaml` | Forces a patched `postcss` version |

## Changing products

Edit `src/data/products.ts`. Each product has an `id`, `name`, `category`, `price` in US dollars, and at least one colour. The first colour is shown by default.

```ts
{
  id: 9,
  name: "Example Tee",
  category: "T-shirts",
  price: 25,
  colors: [{ name: "Grey", hex: "#6e6c70", image: "/products/9g.png" }],
}
```

- **Photos:** put them in `public/products/`. The existing ones are 800 × 1200 PNGs, named by product number and colour (`1g.png` is product 1 in grey). Keep the 2:3 shape so the grid lines up.
- **New category:** add it to both the `Category` type and the `categories` list in the same file. The filter picks it up from there.
