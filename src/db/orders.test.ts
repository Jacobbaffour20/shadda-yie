import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { before, test } from "node:test";
import { eq } from "drizzle-orm";
import { listProducts } from "./catalogue.ts";
import { openDatabase, type Database } from "./index.ts";
import { createOrder, getOrder } from "./orders.ts";
import { orders, products, variants } from "./schema.ts";

// Everything runs on a database in memory, so real data is never touched.
let db: Database;
before(async () => {
  db = await openDatabase();
});

const customer = {
  name: "Test Customer",
  email: "test@example.com",
  phone: "+1 555 010 0000",
  address: "1 Test Street",
  city: "Testville",
  postalCode: "00000",
  country: "Testland",
};

const request = (
  items: { variantId: number; quantity: number }[],
  expectedTotalCents: number,
) => ({ requestId: randomBytes(16).toString("hex"), items, expectedTotalCents, customer });

const stockOf = async (id: number) =>
  (await db.select().from(variants).where(eq(variants.id, id)))[0].stock;

const productAt = async (index: number) => {
  const product = (await listProducts(db))[index];
  return { product, variantIds: product.colors[0].variants.map(({ id }) => id) };
};

test("starter products are complete and only added once", async () => {
  const { seed } = await import("./seed.ts");
  await seed(db);
  const list = await listProducts(db);
  assert.equal(list.length, 8);
  assert.equal(list.flatMap((product) => product.colors).length, 19);
});

test("an order saves its lines, works out the total and reduces stock", async () => {
  const { product, variantIds: [small, medium] } = await productAt(0);
  const result = await createOrder(
    db,
    request(
      [{ variantId: small, quantity: 2 }, { variantId: medium, quantity: 1 }],
      product.priceCents * 3,
    ),
  );
  assert.ok(result.ok);
  const order = await getOrder(db, result.orderId);
  assert.equal(order?.totalCents, product.priceCents * 3);
  assert.deepEqual(order?.items.map(({ size, quantity }) => [size, quantity]), [["S", 2], ["M", 1]]);
  assert.equal(await stockOf(small), 8);
  assert.equal(await stockOf(medium), 9);
});

test("a changed total is refused", async () => {
  const { variantIds: [id] } = await productAt(1);
  const result = await createOrder(db, request([{ variantId: id, quantity: 1 }], 1));
  assert.ok(!result.ok);
  assert.match(result.message, /price has changed/);
  assert.equal(await stockOf(id), 10);
});

test("running out of one item cancels the whole order", async () => {
  const { product, variantIds: [plenty, scarce] } = await productAt(2);
  await db.update(variants).set({ stock: 1 }).where(eq(variants.id, scarce));
  const ordersBefore = await db.$count(orders);
  const result = await createOrder(
    db,
    request(
      [{ variantId: plenty, quantity: 1 }, { variantId: scarce, quantity: 2 }],
      product.priceCents * 3,
    ),
  );
  assert.ok(!result.ok);
  assert.match(result.message, /enough stock/);
  assert.equal(await stockOf(plenty), 10);
  assert.equal(await stockOf(scarce), 1);
  assert.equal(await db.$count(orders), ordersBefore);
});

test("the last item is only sold once", async () => {
  const { product, variantIds: [id] } = await productAt(3);
  await db.update(variants).set({ stock: 1 }).where(eq(variants.id, id));
  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      createOrder(db, request([{ variantId: id, quantity: 1 }], product.priceCents)),
    ),
  );
  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal(await stockOf(id), 0);
});

test("sending the same order twice makes one order", async () => {
  const { product, variantIds: [id] } = await productAt(4);
  const same = request([{ variantId: id, quantity: 1 }], product.priceCents);
  const [first, second] = await Promise.all([createOrder(db, same), createOrder(db, same)]);
  assert.ok(first.ok && second.ok);
  assert.equal(first.orderId, second.orderId);
  // Texts are only sent for the new one.
  assert.deepEqual([first.isNew, second.isNew].sort(), [false, true]);
  assert.equal(await stockOf(id), 9);
});

test("old orders keep the price that was paid", async () => {
  const { product, variantIds: [id] } = await productAt(5);
  const result = await createOrder(
    db,
    request([{ variantId: id, quantity: 1 }], product.priceCents),
  );
  assert.ok(result.ok);
  await db.update(products).set({ priceCents: 1 }).where(eq(products.id, product.id));
  assert.equal((await getOrder(db, result.orderId))?.items[0].unitPriceCents, product.priceCents);
});

test("bad requests are refused", async () => {
  const { product, variantIds: [id] } = await productAt(6);
  const good = request([{ variantId: id, quantity: 1 }], product.priceCents);
  const line = good.items[0];
  const bad: unknown[] = [
    null,
    {},
    { ...good, items: [] },
    { ...good, items: [{ ...line, quantity: 0 }] },
    { ...good, items: [{ ...line, quantity: -1 }] },
    { ...good, items: [{ ...line, quantity: 1.5 }] },
    { ...good, items: [{ ...line, quantity: 11 }] },
    { ...good, items: [line, line] },
    { ...good, items: [{ ...line, variantId: 999_999 }] },
    { ...good, items: [{ ...line, variantId: 99_999_999_999 }] },
    { ...good, requestId: "x" },
  ];
  for (const attempt of bad) {
    assert.equal((await createOrder(db, attempt)).ok, false, JSON.stringify(attempt));
  }
  const result = await createOrder(db, {
    ...good,
    customer: { ...customer, name: "  ", email: "nope" },
  });
  assert.ok(!result.ok);
  assert.deepEqual(Object.keys(result.fields ?? {}).sort(), ["email", "name"]);
  assert.equal(await stockOf(id), 10);
});

test("a phone number is needed, but a postal code isn't", async () => {
  const { product, variantIds: [id] } = await productAt(7);
  const order = (changes: object) => {
    const good = request([{ variantId: id, quantity: 1 }], product.priceCents);
    return createOrder(db, { ...good, customer: { ...customer, ...changes } });
  };
  for (const phone of [undefined, "", "12345", "call me maybe", "1234567890123456", "+", "()-"]) {
    const result = await order({ phone });
    assert.ok(!result.ok, String(phone));
    assert.deepEqual(Object.keys(result.fields ?? {}), ["phone"]);
  }
  for (const phone of ["0555010000", "+1 (555) 010-0000"]) {
    assert.ok((await order({ phone, postalCode: "" })).ok, phone);
  }
});

test("one order can't take all the stock", async () => {
  const { product } = await productAt(7);
  const items = product.colors
    .flatMap((color) => color.variants)
    .slice(0, 3)
    .map(({ id }) => ({ variantId: id, quantity: 7 }));
  const result = await createOrder(db, request(items, product.priceCents * 21));
  assert.ok(!result.ok);
  assert.match(result.message, /up to 20 items/);
});

test("unknown order links find nothing", async () => {
  assert.equal(await getOrder(db, "1"), null);
  assert.equal(await getOrder(db, "00000000-0000-4000-8000-000000000000"), null);
});
