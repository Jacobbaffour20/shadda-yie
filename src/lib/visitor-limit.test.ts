import assert from "node:assert/strict";
import { test } from "node:test";
import { createVisitorLimit, type VisitorLimit } from "./visitor-limit.ts";

const MINUTE = 60 * 1000;
const create = () => createVisitorLimit(10, 15 * MINUTE);

const useUp = (limit: VisitorLimit, address: string, now = 0) => {
  for (let i = 0; i < 10; i++) assert.equal(limit.tryUse(address, now), true);
};

test("one visitor reaching the limit doesn't block another", () => {
  const limit = create();
  useUp(limit, "203.0.113.1");
  assert.equal(limit.tryUse("203.0.113.1", MINUTE), false);
  assert.equal(limit.tryUse("203.0.113.2", MINUTE), true);
  assert.equal(limit.tryUse("203.0.113.1", 15 * MINUTE), true);
});

test("uses can be taken back, one or all", () => {
  const limit = create();
  useUp(limit, "203.0.113.1");
  limit.undo("203.0.113.1");
  assert.equal(limit.tryUse("203.0.113.1", 1), true);
  assert.equal(limit.tryUse("203.0.113.1", 1), false);
  limit.clear("203.0.113.1");
  useUp(limit, "203.0.113.1", 1);
  limit.undo("203.0.113.9");
});

test("changing address within one IPv6 block doesn't help", () => {
  const limit = create();
  useUp(limit, "2001:db8:0:1::1");
  assert.equal(limit.tryUse("2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd", 1), false);
  assert.equal(limit.tryUse("2001:db8:0:2::1", 1), true);
  useUp(limit, "2001:db8::1");
  assert.equal(limit.tryUse("2001:db8::2", 1), false);
  useUp(limit, "::ffff:203.0.113.1");
  assert.equal(limit.tryUse("203.0.113.1", 1), false);
});
