import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { before, test } from "node:test";
import { hashPassword, verifyPassword } from "../lib/password.ts";
import {
  changeOrderStatus,
  deleteProduct,
  getFullOrder,
  listOrders,
  saveProduct,
  type ProductInput,
} from "./admin.ts";
import { listProducts } from "./catalogue.ts";
import { openDatabase, type Database } from "./index.ts";
import { createOrder, getOrder } from "./orders.ts";
import { seed } from "./seed.ts";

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

const find = async (id: number) =>
  (await listProducts(db, { includeHidden: true })).find((product) => product.id === id)!;

/** The same thing the edit form sends when nothing has been changed. */
const toInput = async (id: number): Promise<ProductInput> => {
  const { colors, ...product } = await find(id);
  return {
    ...product,
    colors: colors.map(({ variants, ...color }) => ({
      ...color,
      variants: variants.map(({ size, stock }) => ({ size, stock, previousStock: stock })),
    })),
  };
};

const order = async (productId: number, quantity: number) => {
  const product = await find(productId);
  return createOrder(db, {
    requestId: randomBytes(16).toString("hex"),
    expectedTotalCents: product.priceCents * quantity,
    items: [{ variantId: product.colors[0].variants[0].id, quantity }],
    customer,
  });
};

const firstStock = async (id: number) => (await find(id)).colors[0].variants[0].stock;

test("passwords are checked and never stored as typed", async () => {
  const hash = await hashPassword("correct horse battery");
  assert.ok(!hash.includes("horse"));
  assert.equal(await verifyPassword("correct horse battery", hash), true);
  assert.equal(await verifyPassword("wrong horse battery", hash), false);
  assert.equal(await verifyPassword("", ""), false);
});

test("cancelling an order returns its stock once", async () => {
  assert.ok((await order(1, 3)).ok);
  const [{ id }] = (await listOrders(db, 1)).orders;
  assert.equal((await getFullOrder(db, id))?.email, customer.email);
  assert.equal(await firstStock(1), 7);
  const cancel = { id, from: "awaiting_delivery", to: "cancelled" };
  const results = await Promise.all([changeOrderStatus(db, cancel), changeOrderStatus(db, cancel)]);
  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal(await firstStock(1), 10);
  assert.equal((await changeOrderStatus(db, { id, from: "cancelled", to: "delivered" })).ok, false);
});

test("delivered orders can be put back but not cancelled", async () => {
  assert.ok((await order(1, 1)).ok);
  const [{ id }] = (await listOrders(db, 1)).orders;
  assert.ok((await changeOrderStatus(db, { id, from: "awaiting_delivery", to: "delivered" })).ok);
  assert.equal((await changeOrderStatus(db, { id, from: "delivered", to: "cancelled" })).ok, false);
  assert.equal((await changeOrderStatus(db, { id, from: "awaiting_delivery", to: "cancelled" })).ok, false);
  assert.ok((await changeOrderStatus(db, { id, from: "delivered", to: "awaiting_delivery" })).ok);
});

test("saving without changes changes nothing", async () => {
  const before = await find(3);
  assert.ok((await saveProduct(db, await toInput(3))).ok);
  assert.deepEqual(await find(3), before);
});

test("a product can be added and bought", async () => {
  const result = await saveProduct(db, {
    id: null,
    name: " New Cap ",
    category: "Hats",
    priceCents: 1999,
    isHidden: false,
    colors: [
      {
        id: null,
        name: "Blue",
        hex: "#0000ff",
        image: "/uploads/cap.webp",
        variants: [{ size: "One size", stock: 2, previousStock: null }],
      },
    ],
  } satisfies ProductInput);
  assert.ok(result.ok);
  assert.equal((await find(result.id)).name, "New Cap");
  assert.ok((await order(result.id, 2)).ok);
  assert.equal(await firstStock(result.id), 0);
});

test("editing changes details, colours, sizes and stock together", async () => {
  const input = await toInput(4);
  const [peach, cream] = input.colors;
  input.priceCents = 3500;
  [peach.name, cream.name] = [cream.name, peach.name];
  peach.variants[0].stock = 3;
  peach.variants.pop();
  peach.variants.push({ size: "XXL", stock: 1, previousStock: null });
  assert.ok((await saveProduct(db, input)).ok);
  const saved = await find(4);
  assert.equal(saved.priceCents, 3500);
  assert.deepEqual(saved.colors.map(({ name }) => name), ["Cream", "Peach"]);
  assert.deepEqual(
    saved.colors[0].variants.map(({ size, stock }) => [size, stock]),
    [["S", 3], ["M", 10], ["L", 10], ["XXL", 1]],
  );
});

test("sales made while editing are not overwritten", async () => {
  const input = await toInput(5);
  assert.ok((await order(5, 4)).ok);

  assert.ok((await saveProduct(db, { ...input, name: "Renamed" })).ok);
  assert.equal(await firstStock(5), 6);

  input.name = "Not saved";
  input.colors[0].variants[0].stock = 50;
  const result = await saveProduct(db, input);
  assert.ok(!result.ok);
  assert.match(result.message, /changed while you were editing/);
  assert.equal(await firstStock(5), 6);
  assert.equal((await find(5)).name, "Renamed");
});

test("hidden products can't be seen or bought", async () => {
  assert.ok((await saveProduct(db, { ...(await toInput(6)), isHidden: true })).ok);
  assert.ok(!(await listProducts(db)).some(({ id }) => id === 6));
  assert.equal((await order(6, 1)).ok, false);
});

test("removing a colour keeps old orders", async () => {
  const placed = await order(7, 1);
  assert.ok(placed.ok);
  const input = await toInput(7);
  input.colors.shift();
  assert.ok((await saveProduct(db, input)).ok);
  assert.equal((await getOrder(db, placed.orderId))?.items[0].color, "Grey");
  const [{ id }] = (await listOrders(db, 1)).orders;
  assert.ok((await changeOrderStatus(db, { id, from: "awaiting_delivery", to: "cancelled" })).ok);
});

test("bad product details are refused", async () => {
  const good = await toInput(8);
  const [color] = good.colors;
  const bad: unknown[] = [
    null,
    { ...good, id: 9999 },
    { ...good, name: " " },
    { ...good, priceCents: 0 },
    { ...good, priceCents: 10.5 },
    { ...good, colors: [] },
    { ...good, colors: [color, color] },
    { ...good, colors: [{ ...color, id: 1 }] },
    { ...good, colors: [{ ...color, image: "https://example.com/x.png" }] },
    { ...good, colors: [{ ...color, image: "/uploads/../secret.txt" }] },
    { ...good, colors: [{ ...color, variants: [] }] },
    { ...good, colors: [{ ...color, variants: [{ size: "S", stock: -1, previousStock: 10 }] }] },
  ];
  const before = await find(8);
  for (const attempt of bad) {
    assert.equal((await saveProduct(db, attempt)).ok, false, JSON.stringify(attempt));
  }
  assert.deepEqual(await find(8), before);
});

test("deleting a product keeps its orders, which can still be cancelled", async () => {
  const placed = await order(2, 1);
  assert.ok(placed.ok);
  const { name } = await find(2);
  assert.ok((await deleteProduct(db, 2)).ok);
  assert.equal(await find(2), undefined);
  assert.equal((await getOrder(db, placed.orderId))?.items[0].productName, name);
  const [{ id }] = (await listOrders(db, 1)).orders;
  assert.ok((await changeOrderStatus(db, { id, from: "awaiting_delivery", to: "cancelled" })).ok);
  for (const bad of [2, 9999, 0, "1", null]) {
    assert.equal((await deleteProduct(db, bad)).ok, false);
  }
});

test("deleting every product doesn't bring the starter products back", async () => {
  const empty = await openDatabase();
  const starters = await listProducts(empty);
  assert.ok(starters.length > 0);
  for (const { id } of starters) assert.ok((await deleteProduct(empty, id)).ok);
  await seed(empty);
  assert.deepEqual(await listProducts(empty, { includeHidden: true }), []);
});

test("sizes are listed from small to large, whenever they were added", async () => {
  const input = await toInput(3);
  const small = input.colors[0].variants.shift()!;
  assert.ok((await saveProduct(db, input)).ok);
  for (const size of ["3XL", "2XL", small.size]) {
    input.colors[0].variants.push({ size, stock: 1, previousStock: null });
  }
  assert.ok((await saveProduct(db, input)).ok);
  assert.deepEqual(
    (await find(3)).colors[0].variants.map(({ size }) => size),
    ["S", "M", "L", "XL", "2XL", "3XL"],
  );
});
