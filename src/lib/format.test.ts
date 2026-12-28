import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPrice } from "./format.ts";

test("prices are shown in Ghana cedis", () => {
  assert.equal(formatPrice(2900), "GH₵29.00");
  assert.equal(formatPrice(123450), "GH₵1,234.50");
});
