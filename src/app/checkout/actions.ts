"use server";

import { getDatabase } from "@/db";
import { createOrder, type OrderRequest, type OrderResult } from "@/db/orders";
import { visitorAddress } from "@/lib/visitor";
import { createVisitorLimit } from "@/lib/visitor-limit";

const MAX_ORDERS = 10;
const HOUR_MS = 60 * 60 * 1000;
const orderLimit = createVisitorLimit(MAX_ORDERS, HOUR_MS);

// Anyone can call this directly, so everything in `request` is checked in createOrder.
export const placeOrder = async (request: OrderRequest): Promise<OrderResult> => {
  const address = await visitorAddress();
  // Orders cost nothing to place, so without a limit one person could empty the stock.
  if (address && !orderLimit.tryUse(address)) {
    return { ok: false, message: "That's a lot of orders in one hour. Please try again later." };
  }

  let isPlaced = false;
  try {
    const result = await createOrder(await getDatabase(), request);
    isPlaced = result.ok;
    return result;
  } finally {
    // Only real orders count, so mistakes in the form don't use up the limit.
    if (address && !isPlaced) orderLimit.undo(address);
  }
};
