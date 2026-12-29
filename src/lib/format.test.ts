import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPrice, parseHex } from "./format.ts";

test("prices are shown in Ghana cedis", () => {
  assert.equal(formatPrice(2900), "GH₵29.00");
  assert.equal(formatPrice(123450), "GH₵1,234.50");
});

test("hex codes are accepted however they are typed", () => {
  for (const typed of ["#1f5a45", "1F5A45", " #1F5a45 "]) assert.equal(parseHex(typed), "#1f5a45");
  assert.equal(parseHex("#fA0"), "#ffaa00");
  for (const bad of ["", "#", "green", "#12345", "#1234567"]) assert.equal(parseHex(bad), null);
});
