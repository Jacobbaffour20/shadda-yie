"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { placeOrder } from "@/app/checkout/actions";
import type { CustomerField, OrderResult } from "@/db/orders";
import { clearCart, getCartLines, useCart } from "@/lib/cart";
import type { Product } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";

const fields: {
  name: CustomerField;
  label: string;
  type?: string;
  autoComplete: string;
  maxLength: number;
  optional?: boolean;
}[] = [
  { name: "name", label: "Full name", autoComplete: "name", maxLength: 100 },
  { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 254 },
  { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel", maxLength: 30 },
  { name: "address", label: "Address", autoComplete: "street-address", maxLength: 200 },
  { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
  {
    name: "postalCode",
    label: "Postal code (optional)",
    autoComplete: "postal-code",
    maxLength: 20,
    optional: true,
  },
  { name: "country", label: "Country", autoComplete: "country-name", maxLength: 100 },
];

const newRequestId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

const CheckoutForm = ({ products }: { products: Product[] }) => {
  const router = useRouter();
  const cart = useCart();
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<OrderResult | null>(null);
  // Stays the same when a failed attempt is retried, so a retry can't order twice.
  const requestId = useRef<string | null>(null);

  if (!cart || result?.ok) {
    return <p className="mt-8">{result?.ok ? "Order received…" : "Loading your cart…"}</p>;
  }

  const { lines, totalCents, canOrder } = getCartLines(cart, products);
  if (!canOrder) {
    return (
      <p className="mt-8">
        {lines.length === 0
          ? "Your cart is empty."
          : "Some items in your cart are no longer available in that quantity."}{" "}
        <Link href="/cart" className="font-medium underline">
          Go to your cart
        </Link>
      </p>
    );
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    const form = new FormData(event.currentTarget);
    const customer = Object.fromEntries(
      fields.map(({ name }) => [name, String(form.get(name) ?? "")]),
    ) as Record<CustomerField, string>;
    requestId.current ??= newRequestId();
    const request = {
      requestId: requestId.current,
      expectedTotalCents: totalCents,
      items: lines.map(({ variant, quantity }) => ({ variantId: variant.id, quantity })),
      customer,
    };

    startTransition(async () => {
      let next: OrderResult;
      try {
        next = await placeOrder(request);
      } catch {
        next = {
          ok: false,
          message:
            "We couldn't confirm your order. It is safe to try again: you won't end up with two orders.",
        };
      }
      setResult(next);
      if (next.ok) {
        clearCart();
        router.push(`/orders/${next.orderId}`);
      } else if (!next.fields) {
        // Prices or stock may have changed, so show the current ones.
        router.refresh();
      }
    });
  };

  const problem = result && !result.ok ? result : null;
  const errors = problem?.fields;

  return (
    <div className="mt-8 grid gap-10 md:grid-cols-[1fr_20rem]">
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        {fields.map(({ name, label, type = "text", optional = false, ...input }) => (
          <div key={name} className={["name", "address"].includes(name) ? "sm:col-span-2" : ""}>
            <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
              {label}
            </label>
            <input
              id={name}
              name={name}
              type={type}
              required={!optional}
              aria-invalid={Boolean(errors?.[name])}
              aria-describedby={errors?.[name] ? `${name}-error` : undefined}
              className="h-12 w-full rounded-lg border border-neutral-400 px-3 aria-invalid:border-red-700"
              {...input}
            />
            {errors?.[name] && (
              <p id={`${name}-error`} className="mt-1.5 text-sm text-red-700">
                {errors[name]}
              </p>
            )}
          </div>
        ))}
        <div className="sm:col-span-2">
          <p role="alert" className="text-sm text-red-700">
            {problem?.message}
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="mt-3 h-12 w-full cursor-pointer rounded-full bg-brand px-8 font-medium hover:bg-brand-dark disabled:cursor-wait disabled:bg-neutral-200 sm:w-auto"
          >
            {isPending ? "Placing order…" : "Place order"}
          </button>
          <p className="mt-3 text-sm text-neutral-600">
            Payment is cash on delivery. You pay {formatPrice(totalCents)} when your order arrives.
          </p>
        </div>
      </form>
      <section aria-labelledby="summary" className="order-first md:order-none">
        <h2 id="summary" className="font-semibold">
          Your order
        </h2>
        <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
          {lines.map(({ product, color, variant, quantity }) => (
            <li key={variant.id} className="flex justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{product.name}</p>
                <p className="text-neutral-600">
                  {color.name}, size {variant.size}, quantity {quantity}
                </p>
              </div>
              <p className="tabular-nums">{formatPrice(product.priceCents * quantity)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between font-semibold">
          <p>To pay on delivery</p>
          <p className="tabular-nums">{formatPrice(totalCents)}</p>
        </div>
      </section>
    </div>
  );
};

export default CheckoutForm;
