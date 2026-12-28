import assert from "node:assert/strict";
import { test } from "node:test";
import { createLoginLimit } from "./login-limit.ts";

const MINUTE = 60 * 1000;

const useUp = (limit: ReturnType<typeof createLoginLimit>, address: string, now = 0) => {
  for (let i = 0; i < 10; i++) assert.equal(limit.tryAttempt(address, now), true);
};

test("one visitor's wrong passwords don't lock out another", () => {
  const limit = createLoginLimit();
  useUp(limit, "203.0.113.1");
  assert.equal(limit.tryAttempt("203.0.113.1", MINUTE), false);
  assert.equal(limit.tryAttempt("203.0.113.2", MINUTE), true);
  assert.equal(limit.tryAttempt("203.0.113.1", 15 * MINUTE), true);
});

test("logging in clears the count", () => {
  const limit = createLoginLimit();
  useUp(limit, "203.0.113.1");
  limit.clear("203.0.113.1");
  assert.equal(limit.tryAttempt("203.0.113.1", 1), true);
});

test("changing address within one IPv6 block doesn't help", () => {
  const limit = createLoginLimit();
  useUp(limit, "2001:db8:0:1::1");
  assert.equal(limit.tryAttempt("2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd", 1), false);
  assert.equal(limit.tryAttempt("2001:db8:0:2::1", 1), true);
  useUp(limit, "2001:db8::1");
  assert.equal(limit.tryAttempt("2001:db8::2", 1), false);
  useUp(limit, "::ffff:203.0.113.1");
  assert.equal(limit.tryAttempt("203.0.113.1", 1), false);
});
