"use client";

import { useSyncExternalStore } from "react";
import { getProduct, sizesFor } from "@/data/products";

export type CartItem = {
  productId: number;
  color: string;
  size: string;
  quantity: number;
};

export const MAX_QUANTITY = 10;

const STORAGE_KEY = "shadda-yie-cart";
const listeners = new Set<() => void>();
let items: CartItem[] | null = null;

const clamp = (quantity: number) =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity)));

const isSame = (a: CartItem, b: CartItem) =>
  a.productId === b.productId && a.color === b.color && a.size === b.size;

/** Saved carts can be edited or outlive a product, so keep only lines that still make sense. */
const parse = (raw: string | null): CartItem[] => {
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved.flatMap((item): CartItem[] => {
      const product = getProduct(Number(item?.productId));
      if (
        !product ||
        !product.colors.some(({ name }) => name === item.color) ||
        !sizesFor(product).includes(item.size) ||
        !Number.isFinite(item.quantity)
      ) {
        return [];
      }
      return [
        {
          productId: product.id,
          color: item.color,
          size: item.size,
          quantity: clamp(item.quantity),
        },
      ];
    });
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

export const addToCart = (item: CartItem) => {
  const current = getItems();
  save(
    current.some((line) => isSame(line, item))
      ? current.map((line) =>
          isSame(line, item)
            ? { ...line, quantity: clamp(line.quantity + item.quantity) }
            : line,
        )
      : [...current, { ...item, quantity: clamp(item.quantity) }],
  );
};

export const setQuantity = (item: CartItem, quantity: number) =>
  save(
    getItems().map((line) =>
      isSame(line, item) ? { ...line, quantity: clamp(quantity) } : line,
    ),
  );

export const removeFromCart = (item: CartItem) =>
  save(getItems().filter((line) => !isSame(line, item)));

/** The cart lines, or `null` until the browser has loaded the saved cart. */
export const useCart = () =>
  useSyncExternalStore<CartItem[] | null>(subscribe, getItems, () => null);
