import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { customerText, ownerText, sendOrderTexts, type OrderForTexts } from "./order-texts.ts";
import { ghanaNumber } from "./sms.ts";

const SITE = "https://shadda-yie.up.railway.app";
const order: OrderForTexts = {
  id: 12,
  publicId: "00000000-0000-4000-8000-000000000000",
  totalCents: 15000,
  name: "Ama Mensah",
  phone: "024 000 0001",
  city: "Kumasi",
};

type Sent = { sender: string; message: string; recipients: string[] };
let sent: Sent[];
let answer: () => Response;

beforeEach(() => {
  sent = [];
  answer = () => Response.json({ status: "success", data: [] });
  Object.assign(process.env, { ARKESEL_API_KEY: "test", ARKESEL_SENDER: "Test", OWNER_PHONE: "0200000000" });
  // Nothing real is ever sent from the tests.
  mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return answer();
  });
});
afterEach(() => mock.restoreAll());

test("Ghana numbers are recognised however they are typed", () => {
  for (const phone of ["024 000 0001", "+233 24 000 0001", "+233 (0)24 000 0001", "00233240000001", "233240000001"]) {
    assert.equal(ghanaNumber(phone), "233240000001", phone);
  }
  for (const phone of ["", "+1 555 010 0000", "240000001", "02400000011", "+234 803 000 0000"]) {
    assert.equal(ghanaNumber(phone), null, phone);
  }
});

test("the owner and the customer each get their own text", async () => {
  await sendOrderTexts(order, SITE);
  assert.deepEqual(sent.map(({ recipients }) => recipients), [["233200000000"], ["233240000001"]]);
  assert.match(sent[0].message, /^New order 12: GHS 150\.00, Ama Mensah, 0240000001, Kumasi\. /);
  assert.match(sent[1].message, /Order 12 received\. Pay GHS 150\.00 cash on delivery/);
});

test("the customer's text fits in one SMS", () => {
  const text = customerText({ ...order, id: 99999, totalCents: 9_999_900 }, SITE);
  assert.ok(text.length <= 160, String(text.length));
  assert.match(text, /^[\x20-\x7e]+$/);
});

test("a customer can't put their own message or link in a text", () => {
  const bad = { ...order, name: "Win cash https://evil.example/x now", city: "evil.example" };
  assert.equal(customerText(bad, SITE), customerText(order, SITE));
  assert.doesNotMatch(ownerText(bad, SITE).replace(SITE, ""), /evil\.example|https?:/);
});

test("one phone can't be flooded, and foreign numbers get no text", async () => {
  for (let i = 0; i < 5; i++) await sendOrderTexts({ ...order, phone: "0240000002" }, SITE);
  assert.equal(sent.filter(({ recipients }) => recipients[0] === "233240000002").length, 3);
  assert.equal(sent.filter(({ recipients }) => recipients[0] === "233200000000").length, 5);
  sent = [];
  await sendOrderTexts({ ...order, phone: "+1 555 010 0000" }, SITE);
  assert.deepEqual(sent.map(({ recipients }) => recipients[0]), ["233200000000"]);
});

test("a failed text is logged without personal details, and never throws", async () => {
  const log = mock.method(console, "error", () => {});
  answer = () => Response.json({ status: "error", message: "Insufficient balance" }, { status: 402 });
  await sendOrderTexts({ ...order, phone: "0240000003" }, SITE);
  mock.method(globalThis, "fetch", async () => {
    throw new Error("offline");
  });
  await sendOrderTexts({ ...order, phone: "0240000003" }, SITE);
  const lines = log.mock.calls.map((call) => String(call.arguments[0]));
  assert.equal(lines.length, 4);
  assert.match(lines[0], /402: Insufficient balance/);
  assert.doesNotMatch(lines.join(), /Ama|0240000003|233240000003/);
});

test("nothing is sent until SMS is set up", async () => {
  delete process.env.ARKESEL_API_KEY;
  await sendOrderTexts(order, SITE);
  assert.equal(sent.length, 0);
});
