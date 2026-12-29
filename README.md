# Shadda Yie

An online clothing store, built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 and Postgres (through Drizzle ORM).

For what changed and why, see the [development log](DEVLOG.md).

## Status

Products, stock, the cart, orders paid in cash on delivery, and the admin dashboard work. There is no online payment, and **product names, prices, sizes and stock are placeholders**.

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
| `npm test` | Tests ordering, the admin logic and the login limit, on temporary databases |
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
| `src/components/HomeLink.tsx` | The logo: leads to the shop, or to the dashboard on admin pages |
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
| `src/db/admin.ts` | Order status changes, and saving and deleting products |
| `src/db/index.ts`, `src/db/location.ts` | Open the database, and decide where it is kept |
| `src/instrumentation.ts` | Opens the database when the server starts |
| `drizzle/` | Migrations, applied automatically at startup |
| `src/lib/cart.ts` | Cart storage and the `useCart` hook |
| `src/lib/catalogue.ts` | Product types and the 10-per-item limit |
| `src/lib/admin.ts` | Login, logout and the `requireAdmin` check |
| `src/lib/password.ts` | Password hashing |
| `src/lib/order-texts.ts`, `src/lib/sms.ts` | Write and send the texts about new orders |
| `src/lib/site-url.ts` | The address used for links in texts |
| `src/lib/visitor-limit.ts`, `src/lib/visitor.ts` | Limit wrong passwords and orders for each visitor |
| `src/lib/railway.ts` | Tells whether the site is running on Railway |
| `src/lib/format.ts` | Price formatting |
| `public/products/` | Product photos |
| `pnpm-workspace.yaml` | Forces a patched `postcss` version |

## Database

The database is Postgres, running inside the app through [PGlite](https://pglite.dev), so there is nothing to install. It is created and filled with the starter products the first time the site starts.

- **Where it is:** the `.shadda-yie` folder in your user folder. It is outside the project because OneDrive can corrupt a database it is syncing. Set `SHADDA_DB_DIR` to use another folder.
- **One server at a time:** only one program can open it. A second dev server shows an "already in use" error.
- **Changing tables:** edit `schema.ts`, run `npm run db:generate`, then restart the site.
- **Live site:** the same database runs on Railway, stored on a volume. This suits one small server. A busier shop would need a hosted Postgres database, and `src/db/index.ts` changed to connect to it.

## Admin dashboard

Set a password first, from the project folder:

```bash
npm run admin:password
```

Then log in at http://localhost:3000/admin.

- **Orders:** see every order with the customer's phone number and address, and the cash to collect. Mark an order as delivered and paid once you have the money, or cancel it, for example if the customer refuses it. Cancelling puts its items back in stock and can't be undone.
- **Products:** add and edit products, colours, sizes, stock and photos. Choose the category from the list, or "New category…" to add one. Tick the sizes from S to 3XL, and type any others, such as shoe sizes. Untick "Show in the shop" to hide a product, or delete it from the product list. Deleting can't be undone, but past orders are kept.
- **Photos:** JPG, PNG or WebP, up to 10 MB. They are resized to 800 × 1200 with a light background to match the others, and saved in `.shadda-yie/uploads`.

**Security**

- Only a hash of the password is saved, in `.env.local`, which git ignores. Forgotten passwords can't be recovered: run the command again to set a new one, which also logs everyone out.
- A login lasts 7 days. After 10 wrong passwords, that visitor has to wait 15 minutes. On your own computer, everyone counts as one visitor.
- Every admin page and action must call `requireAdmin()` first. The shared layout doesn't protect them.

`src/db/seed.ts` only fills a new database, so deleted products don't come back. Editing it doesn't change products that already exist.

## Hosting on Railway

The live site is https://shadda-yie.up.railway.app. It is the `shop` service in the `shadda-yie` Railway project, and it publishes the `backend-and-dashboard` branch.

To set it up again from nothing:

1. Create a service from this GitHub repository, and choose the branch to publish.
2. Attach a volume to it, with the mount path `/data`. The database and uploaded photos are kept there. The site refuses to run without one, because every deploy would erase them.
3. Add the variable `ADMIN_PASSWORD_HASH`. Run `npm run admin:password` on your computer, then copy the value after `=` from `.env.local`. Never commit it or share it.
4. Set the healthcheck path to `/`, so a broken version is never made live.
5. Under Networking, generate a domain.

Good to know:

- Railway builds with the versions in `.node-version` and `packageManager`, and runs `npm run build` and `npm run start`.
- Pushing to the chosen branch publishes it, once Railway has been given access to the repository on GitHub. Without that access, Railway forgets the chosen branch and builds the default one, `starter`, so check the branch under Settings, then Source, before deploying. The site is offline briefly each time, because only one copy can use the volume.
- Keep it to one replica.
- The live shop has its own products, orders and photos, separate from those on your computer. It begins with the starter products.
- The volume holds the only copy of the live shop's data. Scheduled backups need Railway's Pro plan.

## How the cart and orders work

The cart is saved in the browser's `localStorage`, so it survives a refresh but stays on that device. It holds only item numbers and quantities, with up to 10 of each item. Names, prices and stock always come from the database.

When an order is placed, the server:

1. Checks everything the browser sent.
2. Works out the total from the database, and refuses the order if it differs from what the customer was shown.
3. Reduces stock and saves the order together. If any item has run out, nothing is saved.

Sending the same order twice makes one order. Order lines keep the name and price from the time of the order.

**Payment is cash on delivery, in Ghana cedis.** The currency is set in `src/lib/format.ts`, and prices are stored in whole pesewas. Checkout asks for a phone number so that delivery can be arranged. The postal code is optional.

To limit fake orders, which cost nothing to place:

- One order can have up to 20 items in total.
- On the live site, one visitor can place up to 10 orders an hour. People sharing an internet connection can count as one visitor.

### Order texts (SMS)

When SMS is set up, each new order sends two texts through [Arkesel](https://arkesel.com): one to the owner with the order's details, and one to the customer with the total and a link to track the order. **Until then, nobody is told about new orders**, so check the dashboard regularly. It has to be set up with these variables in Railway:

| Variable | Value |
| --- | --- |
| `ARKESEL_API_KEY` | The API key from the Arkesel dashboard. Keep it secret |
| `ARKESEL_SENDER` | The sender name Arkesel approved, up to 11 characters, such as `ShaddaYie` |
| `OWNER_PHONE` | The Ghana phone number that gets the alerts |

- Only Ghana numbers are texted, and a customer's number gets up to 3 texts a day. This protects the SMS credit, and people whose number is used by someone else.
- The customer's text never includes anything typed at checkout. Otherwise anyone could send their own message to a stranger in the shop's name.
- If a text can't be sent, the order is still saved, and the reason is in Railway's logs. It isn't sent again.
