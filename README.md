# Shadda Yie

An online clothing store, built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 and Postgres (through Drizzle ORM).

For what changed and why, see the [development log](DEVLOG.md).

## Status

Products, stock, the cart, test orders and the admin dashboard work. There is no payment yet, and **product names, prices, sizes and stock are placeholders**.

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
| `npm test` | Tests ordering and the admin logic, on a temporary database |
| `npm run db:generate` | Creates a migration after `schema.ts` changes |
| `npm run admin:password` | Sets the admin password |
| `npm run db:reset` | Deletes the local database, **including all products and orders** |

Stop the development server before running a build, because both write to `.next`.

Install packages with pnpm, not npm: the versions are locked in `pnpm-lock.yaml`.

## Where things are

| Path | Purpose |
| --- | --- |
| `src/app/layout.tsx` | Page shell: fonts, browser title, navbar and footer |
| `src/app/page.tsx` | Homepage: banner and product list |
| `src/app/products/[id]/page.tsx` | Product page, such as `/products/1?color=Green` |
| `src/app/cart/page.tsx` | Cart page |
| `src/app/checkout/page.tsx` | Checkout page |
| `src/app/checkout/actions.ts` | Receives orders on the server |
| `src/app/orders/[id]/page.tsx` | Order confirmation |
| `src/app/globals.css` | Tailwind setup and brand colours (`brand`, `brand-dark`, `ink`) |
| `src/app/not-found.tsx` | "Page not found" page |
| `src/app/admin/` | Dashboard pages, their actions, and photo uploads |
| `src/app/uploads/[name]/route.ts` | Serves uploaded photos |
| `src/components/admin/` | Dashboard forms and buttons |
| `src/components/Navbar.tsx` | Top bar that stays in view |
| `src/components/ProductList.tsx` | Product grid; holds the selected category |
| `src/components/CategoryFilter.tsx` | Category buttons; a hamburger menu below 640px |
| `src/components/ProductCard.tsx` | One product in the grid; links to its page |
| `src/components/ProductDetails.tsx` | Product page content: colour, size and "Add to cart" |
| `src/components/ColorSwatches.tsx` | Colour buttons, shared by the grid and product page |
| `src/components/CartView.tsx` | Cart contents, quantities and subtotal |
| `src/components/CheckoutForm.tsx` | Checkout form and order summary |
| `src/components/CartLink.tsx` | Navbar cart link with the item count |
| `src/components/Footer.tsx` | Footer |
| `src/db/schema.ts` | Database tables |
| `src/db/seed.ts` | Starter products for an empty database |
| `src/db/catalogue.ts` | Reads products and stock |
| `src/db/orders.ts` | Checks and saves orders |
| `src/db/admin.ts` | Order status changes and product saving |
| `src/db/index.ts`, `src/db/location.ts` | Open the database, and decide where it is kept |
| `src/instrumentation.ts` | Opens the database when the server starts |
| `drizzle/` | Migrations, applied automatically at startup |
| `src/lib/cart.ts` | Cart storage and the `useCart` hook |
| `src/lib/catalogue.ts` | Product types and the 10-per-item limit |
| `src/lib/admin.ts` | Login, logout and the `requireAdmin` check |
| `src/lib/password.ts` | Password hashing |
| `src/lib/checkout.ts` | Decides whether checkout is on |
| `src/lib/format.ts` | Price formatting |
| `public/products/` | Product photos |
| `pnpm-workspace.yaml` | Forces a patched `postcss` version |

## Database

The database is Postgres, running inside the app through [PGlite](https://pglite.dev), so there is nothing to install. It is created and filled with the starter products the first time the site starts.

- **Where it is:** the `.shadda-yie` folder in your user folder. It is outside the project because OneDrive can corrupt a database it is syncing. Set `SHADDA_DB_DIR` to use another folder.
- **One server at a time:** only one program can open it. A second dev server shows an "already in use" error.
- **Changing tables:** edit `schema.ts`, run `npm run db:generate`, then restart the site.
- **Going live:** this setup is for one computer. A live site needs a hosted Postgres database, and `src/db/index.ts` changed to connect to it.

## Admin dashboard

Set a password first, from the project folder:

```bash
npm run admin:password
```

Then log in at http://localhost:3000/admin.

- **Orders:** see every order, mark it as sent, or cancel it. Cancelling puts its items back in stock and can't be undone.
- **Products:** add and edit products, colours, sizes, stock and photos. Untick "Show in the shop" to hide a product. There is no delete, so nothing is lost by mistake.
- **Photos:** JPG, PNG or WebP, up to 10 MB. They are resized to 800 × 1200 with a light background to match the others, and saved in `.shadda-yie/uploads`.

**Security**

- Only a hash of the password is saved, in `.env.local`, which git ignores. Forgotten passwords can't be recovered: run the command again to set a new one, which also logs everyone out.
- A login lasts 7 days. After 10 wrong passwords, login stops for 15 minutes for everyone.
- Every admin page and action must call `requireAdmin()` first. The shared layout doesn't protect them.

`src/db/seed.ts` only fills an empty database. Editing it doesn't change products that already exist.

## How the cart and orders work

The cart is saved in the browser's `localStorage`, so it survives a refresh but stays on that device. It holds only item numbers and quantities, with up to 10 of each item. Names, prices and stock always come from the database.

When an order is placed, the server:

1. Checks everything the browser sent.
2. Works out the total from the database, and refuses the order if it differs from what the customer was shown.
3. Reduces stock and saves the order together. If any item has run out, nothing is saved.

Sending the same order twice makes one order. Order lines keep the name and price from the time of the order.

**Checkout is off on a live site.** It collects names and addresses but can't take payment yet, so it only works with `npm run dev`, or when `ENABLE_TEST_CHECKOUT=true` is set. Test orders do reduce stock.
