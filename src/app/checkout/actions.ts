"use server";

import { getDatabase } from "@/db";
import { createOrder, type OrderRequest, type OrderResult } from "@/db/orders";
import { isCheckoutEnabled } from "@/lib/checkout";

// Anyone can call this directly, so everything in `request` is checked in createOrder.
export const placeOrder = async (request: OrderRequest): Promise<OrderResult> => {
  if (!isCheckoutEnabled()) {
    return { ok: false, message: "Online checkout isn't available yet." };
  }
  return createOrder(await getDatabase(), request);
};
