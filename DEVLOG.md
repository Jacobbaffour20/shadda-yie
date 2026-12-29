# Development log

What changed and why, newest first. For how the project works now, see the [README](README.md).

## 2026-12-29

### Easier product editing

- Products can be deleted from the product list, after a confirmation. Past orders keep their own copy of names and prices. Uploaded photo files are not removed.
- The category is chosen from a list, with "New category…" for others.
- Sizes S to 3XL are tick boxes. Other sizes, such as shoe sizes, can still be typed. Sizes are always listed from small to large.
- Colours have a hex code box beside the colour picker.
- **Problem fixed:** the starter products would have come back at the next start if every product had been deleted. They are now only added to a new database.
- **Checked:** 39 automated tests, lint, types and production build. The new form controls were not tried in a browser.

## 2026-12-28

### Project paused

- This was a trial to test ideas. Work stops here, and a new project is planned later.
- The products, prices and stock are still placeholders.
- Order texts are built but off, because the Arkesel details were never added. No real text has been sent.
- The shop was still online at Railway when this was written, so it could still take orders and use Railway credit.

### Texts about new orders

- Each new order can text the owner and the customer, through Arkesel. It is off until the Arkesel details are added in Railway.
- Chose Arkesel because it is based in Ghana and costs far less per text there than Twilio.
- Texts are sent after the customer has seen their confirmation, so a slow or broken SMS service can't delay or lose an order.
- The customer's text leaves out their name, because checkout could otherwise be used to send scam messages to strangers. Links are removed from what the owner is sent, too.
- Amounts are written as "GHS", because the cedi sign would make each text cost more.
- **Checked:** 35 automated tests, lint, types and production build; and ordering on a production copy with a slow, pretend SMS service. No real text has been sent yet.

### Logo in the admin area

- On admin pages, the Shadda Yie logo now leads to the dashboard home (Orders) instead of the shop. In the shop it still leads to the homepage.

### Prices in Ghana cedis

- All prices are now shown and entered in cedis (GH₵) instead of US dollars.
- The numbers were not converted: $29.00 became GH₵29.00. The starter prices were placeholders anyway.
- Raised the highest price allowed from 10,000 to 100,000.
- **Checked:** 28 automated tests, lint, types, production build, and the product page in the browser.

### Cash on delivery

- Customers can now order on the live shop and pay in cash when the order arrives. The setting that kept checkout off there is gone.
- Checkout asks for a phone number, because delivery and payment have to be arranged with the customer. The postal code is optional.
- Orders are now "To deliver", "Delivered and paid" or "Cancelled". With cash on delivery, delivery and payment happen together, so there is one step for both. Existing orders are converted automatically.
- Added limits, because these orders cost nothing to place and each one takes stock: 20 items per order, and 10 orders an hour for each visitor to the live site.
- **Checked:** 27 automated tests; upgrading a database with old orders; lint, types and production build; and, in the browser on a production copy at phone size, ordering, a wrong phone number, the hourly limit, and marking an order as delivered.

### Live on Railway

- The shop is online at https://shadda-yie.up.railway.app, published from the `backend-and-dashboard` branch.
- The first address, `shop-production-b8f573b4.up.railway.app`, was replaced with this shorter one and no longer works.
- For about the first minute, Railway's network returned a few 404s for pages that exist, while the new address spread. They never reached the shop, and 150 out of 150 later requests loaded.
- **Problem found:** adding the admin password made Railway build the old `starter` branch, because it can't read the repository's branches without access on GitHub. That build failed, so the shop wasn't affected. Reconnecting the right branch fixed that deployment, but it can happen again until access is given.
- **Checked on the live site:** product pages, photos and the cart; admin pages and photo uploads refuse visitors who aren't logged in; checkout is off.

### Ready to host on Railway

- Chose Railway because it offers permanent storage, so the database and photos can stay as they are. Most free hosting erases files on every restart.
- On Railway, the database and photos are kept on the attached volume. The site refuses to run without one.
- **Problem fixed:** the lock that stops two servers sharing a database could have kept the shop offline after a crash. A new container reuses process numbers, so an old lock can look active. Railway never runs two copies with one volume, so the lock isn't used there.
- **Problem fixed:** anyone could lock the owner out of the dashboard with 10 wrong passwords. Wrong passwords are now counted for each visitor. The address comes from a header set by Railway and is trusted only there.
- Pinned the Node and pnpm versions, so Railway builds with the ones that were tested.
- **Checked:** 6 new automated tests (25 in total); lint, types, production build and `pnpm audit`; and a production copy with Railway's settings on Windows: empty volume, lockout, login, crash and restart. The first Railway build then confirmed that it works on Linux.

### Admin dashboard

- Added `/admin`, with one password-protected owner account, an order list, order details, and product editing with photo uploads.
- The password is set with a command and stored only as a scrypt hash. Sessions are stored hashed in the database, so they can be ended and a copied database can't be used to log in.
- Saving a product only changes the stock numbers that were edited, and refuses if that item sold in the meantime. Otherwise, a form left open could undo sales.
- Products can be hidden but not deleted.
- Uploaded photos are converted to one size and format, which also removes hidden details such as location.
- Added a "Page not found" page. The default one turned black when the computer was in dark mode.
- Product and order numbers can skip ahead after the server is stopped suddenly. This is normal for Postgres.
- **Checked:** 10 new automated tests (19 in total); logged-out access to every admin page and action; repeated wrong passwords; a full order and product flow in the browser at desktop and phone sizes; lint, production build and `pnpm audit`.

### Backend: database and orders

- Products, prices, sizes and stock moved from `src/data/products.ts` into a Postgres database.
- Added a checkout form, saved orders and a confirmation page. No payment is taken.
- Chose PGlite, which runs Postgres inside the app, so development needs no account or installation. Moving to hosted Postgres later should keep the same tables and queries.
- The database is kept outside the project folder, because the project is in OneDrive and syncing a live database can corrupt it.
- Prices are now stored in whole cents, so sums are exact.
- The cart now stores item numbers, so carts saved by the earlier version start empty.
- Sizes that are out of stock can't be chosen, and the cart says when there isn't enough stock.
- Checkout is off on a live site by default, because it collects personal details and there is no payment or admin area.
- The confirmation page leaves out the name, email and address, since anyone with the link can open it.
- **Bug found and fixed:** in development, the first page after a restart failed, because React's development tools can't handle a page that is still opening the database. The database now opens when the server starts.
- `pnpm-workspace.yaml` also forces a patched `esbuild` for a development tool.
- **Checked:** 9 automated tests covering totals, stock, duplicates and bad input; the full flow in the browser; restarting after a crash; lint, production build and `pnpm audit`.

### Product pages and cart

- Each product has its own page with colour and size choices and an "Add to cart" button. The colour picked in the grid carries over to the page.
- Added a cart page with quantities, removal and a subtotal, and a cart link with an item count in the navbar.
- The cart is kept in the browser, because there are no user accounts or database yet.
- Sizes are placeholders set by category.
- There is no checkout button. Taking payment needs a payment account, and the cart page says checkout isn't available yet.
- "Shop all" now goes to the homepage grid from any page.
- **Checked:** lint, production build, and the full flow in the browser at desktop and phone sizes: choosing a colour and size, adding, changing quantity, removing, reloading, and loading a damaged saved cart.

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

- Replace the placeholder names, prices, sizes and stock.
- Turn on order texts: get a sender name approved by Arkesel, then add the details in Railway and send a real test.
- Decide whether to charge for delivery, and which areas to deliver to. Neither is shown at checkout.
- Connect a payment provider, if online payment is wanted.
- Give Railway access to the repository on GitHub. Until then, pushes don't publish.
- Decide how to back up the live shop's data. Scheduled backups need Railway's Pro plan.
- If the shop moves to publishing from `starter`, merge first, then change the branch in Railway.
- Confirm the rights to use the product photos, some of which show Nike and Jordan shoes.
