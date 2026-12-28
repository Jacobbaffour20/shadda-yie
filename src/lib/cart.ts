"use client";

import { useSyncExternalStore } from "react";
import { MAX_QUANTITY, type Product, type Variant } from "@/lib/catalogue";

export type CartItem = { variantId: number; quantity: number };

const STORAGE_KEY = "shadda-yie-cart-v2";
const listeners = new Set<() => void>();
let items: CartItem[] | null = null;

const clamp = (quantity: number) =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity)));

/** Saved carts can be edited or damaged, so keep only lines that make sense. */
const parse = (raw: string | null): CartItem[] => {
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    const quantities = new Map<number, number>();
    for (const item of saved) {
      if (Number.isInteger(item?.variantId) && Number.isFinite(item.quantity)) {
        quantities.set(item.variantId, clamp(item.quantity));
      }
    }
    return [...quantities].map(([variantId, quantity]) => ({ variantId, quantity }));
  } catch {
    return [];
  }
};

const read = () => {
  try {
    return parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
};

const getItems = () => (items ??= read());

const save = (next: CartItem[]) => {
  items = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked or full: the cart still works until the page closes.
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  // Keeps the cart in step when it changes in another tab.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    items = read();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
};

export const addToCart = (variantId: number) => {
  const current = getItems();
  save(
    current.some((item) => item.variantId === variantId)
      ? current.map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: clamp(item.quantity + 1) }
            : item,
        )
      : [...current, { variantId, quantity: 1 }],
  );
};

export const setQuantity = (variantId: number, quantity: number) =>
  save(
    getItems().map((item) =>
      item.variantId === variantId ? { ...item, quantity: clamp(quantity) } : item,
    ),
  );

export const removeFromCart = (variantId: number) =>
  save(getItems().filter((item) => item.variantId !== variantId));

export const clearCart = () => save([]);

/** The cart items, or `null` until the browser has loaded the saved cart. */
export const useCart = () =>
  useSyncExternalStore<CartItem[] | null>(subscribe, getItems, () => null);

export const maxQuantity = (variant: Variant) => Math.min(MAX_QUANTITY, variant.stock);

/** Matches cart items to products. Items that are no longer sold are left out. */
export const getCartLines = (cart: CartItem[], products: Product[]) => {
  const byVariant = new Map(
    products.flatMap((product) =>
      product.colors.flatMap((color) =>
        color.variants.map((variant) => [variant.id, { product, color, variant }] as const),
      ),
    ),
  );
  const lines = cart.flatMap(({ variantId, quantity }) => {
    const match = byVariant.get(variantId);
    return match ? [{ ...match, quantity }] : [];
  });
  return {
    lines,
    totalCents: lines.reduce(
      (total, { product, quantity }) => total + product.priceCents * quantity,
      0,
    ),
    canOrder:
      lines.length > 0 &&
      lines.every(({ variant, quantity }) => quantity <= maxQuantity(variant)),
  };
};
