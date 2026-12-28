"use client";

import Image from "next/image";
import Link from "next/link";
import { getProduct } from "@/data/products";
import { MAX_QUANTITY, removeFromCart, setQuantity, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

const stepButton =
  "size-11 cursor-pointer rounded-full text-lg hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent";

const CartView = () => {
  const cart = useCart();

  if (!cart) return <p className="mt-8">Loading your cart…</p>;

  const lines = cart.flatMap((item) => {
    const product = getProduct(item.productId);
    const color = product?.colors.find(({ name }) => name === item.color);
    return product && color ? [{ item, product, color }] : [];
  });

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

  const subtotal = lines.reduce(
    (total, { item, product }) => total + product.price * item.quantity,
    0,
  );

  return (
    <>
      <ul className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
        {lines.map(({ item, product, color }) => {
          const label = `${product.name}, ${color.name.toLowerCase()}, size ${item.size}`;
          return (
            <li key={`${item.productId}-${item.color}-${item.size}`} className="flex gap-4 py-6">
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
                    {formatPrice(product.price * item.quantity)}
                  </p>
                </div>
                <p className="mt-1 text-sm text-neutral-600">
                  {color.name}, size {item.size}
                </p>
                <div className="mt-auto flex items-center justify-between gap-4">
                  <div
                    role="group"
                    aria-label={`Quantity of ${label}`}
                    className="flex items-center rounded-full border border-neutral-300"
                  >
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={item.quantity <= 1}
                      onClick={() => setQuantity(item, item.quantity - 1)}
                      className={stepButton}
                    >
                      −
                    </button>
                    <span aria-live="polite" className="w-6 text-center text-sm tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={item.quantity >= MAX_QUANTITY}
                      onClick={() => setQuantity(item, item.quantity + 1)}
                      className={stepButton}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${label}`}
                    onClick={() => removeFromCart(item)}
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
        <p className="tabular-nums">{formatPrice(subtotal)}</p>
      </div>
      <p className="mt-2 text-sm text-neutral-600">
        Online checkout isn&apos;t available yet. Your cart is saved in this browser.
      </p>
    </>
  );
};

export default CartView;
