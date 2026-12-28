"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import {
  getCartLines,
  maxQuantity,
  removeFromCart,
  setQuantity,
  useCart,
} from "@/lib/cart";
import type { Product } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";

const stepButton =
  "size-11 cursor-pointer rounded-full text-lg hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent";

type Props = { products: Product[]; checkoutEnabled: boolean };

const CartView = ({ products, checkoutEnabled }: Props) => {
  const cart = useCart();

  // Drops items that are no longer sold, so the count in the navbar stays right.
  useEffect(() => {
    if (!cart) return;
    const sold = new Set(
      getCartLines(cart, products).lines.map(({ variant }) => variant.id),
    );
    cart
      .filter(({ variantId }) => !sold.has(variantId))
      .forEach(({ variantId }) => removeFromCart(variantId));
  }, [cart, products]);

  if (!cart) return <p className="mt-8">Loading your cart…</p>;

  const { lines, totalCents, canOrder } = getCartLines(cart, products);

  if (lines.length === 0) {
    return (
      <div className="mt-8">
        <p>Your cart is empty.</p>
        <Link
          href="/#products"
          className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-medium hover:bg-brand-dark"
        >
          Shop all
        </Link>
      </div>
    );
  }

  return (
    <>
      <ul className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
        {lines.map(({ product, color, variant, quantity }) => {
          const label = `${product.name}, ${color.name.toLowerCase()}, size ${variant.size}`;
          const limit = maxQuantity(variant);
          return (
            <li key={variant.id} className="flex gap-4 py-6">
              <Image
                src={color.image}
                alt=""
                width={800}
                height={1200}
                sizes="96px"
                className="h-36 w-24 shrink-0 rounded-lg bg-neutral-100 object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <Link
                    href={`/products/${product.id}?color=${encodeURIComponent(color.name)}`}
                    className="font-medium hover:underline"
                  >
                    {product.name}
                  </Link>
                  <p className="tabular-nums">
                    {formatPrice(product.priceCents * quantity)}
                  </p>
                </div>
                <p className="mt-1 text-sm text-neutral-600">
                  {color.name}, size {variant.size}
                </p>
                {quantity > limit && (
                  <p className="mt-1 text-sm text-red-700">
                    {limit === 0 ? "Out of stock. Remove it to check out." : `Only ${limit} left.`}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between gap-4">
                  <div
                    role="group"
                    aria-label={`Quantity of ${label}`}
                    className="flex items-center rounded-full border border-neutral-300"
                  >
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity(variant.id, Math.max(1, Math.min(quantity - 1, limit)))}
                      className={stepButton}
                    >
                      −
                    </button>
                    <span aria-live="polite" className="w-6 text-center text-sm tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={quantity >= limit}
                      onClick={() => setQuantity(variant.id, quantity + 1)}
                      className={stepButton}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${label}`}
                    onClick={() => removeFromCart(variant.id)}
                    className="cursor-pointer py-3 text-sm underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex justify-between text-lg font-semibold">
        <p>Subtotal</p>
        <p className="tabular-nums">{formatPrice(totalCents)}</p>
      </div>
      {!checkoutEnabled && (
        <p className="mt-2 text-sm text-neutral-600">
          Online checkout isn&apos;t available yet. Your cart is saved in this browser.
        </p>
      )}
      {checkoutEnabled && canOrder && (
        <Link
          href="/checkout"
          className="mt-6 block rounded-full bg-brand px-6 py-3 text-center font-medium hover:bg-brand-dark"
        >
          Checkout
        </Link>
      )}
    </>
  );
};

export default CartView;
