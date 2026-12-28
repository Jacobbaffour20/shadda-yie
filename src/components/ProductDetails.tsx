"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ColorSwatches from "@/components/ColorSwatches";
import { addToCart, maxQuantity, useCart } from "@/lib/cart";
import type { Product } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";

type Props = {
  product: Product;
  initialColor: string;
};

type Status = "idle" | "needs-size" | "added";

const ProductDetails = ({ product, initialColor }: Props) => {
  const [colorName, setColorName] = useState(initialColor);
  const [size, setSize] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const cart = useCart();

  // Looked up by name, so that fresh stock from the server is picked up.
  const color = product.colors.find(({ name }) => name === colorName) ?? product.colors[0];
  const variant = color.variants.find((option) => option.size === size);
  const inCart = cart?.find((item) => item.variantId === variant?.id)?.quantity ?? 0;
  const limit = variant ? maxQuantity(variant) : null;
  const isFull = limit !== null && inCart >= limit;

  const add = () => {
    if (!variant) {
      setStatus("needs-size");
      return;
    }
    addToCart(variant.id);
    setStatus("added");
  };

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12">
      <div className="overflow-hidden rounded-xl bg-neutral-100">
        <Image
          src={color.image}
          alt={`${product.name} in ${color.name.toLowerCase()}`}
          width={800}
          height={1200}
          priority
          sizes="(min-width: 1024px) 488px, (min-width: 768px) 50vw, 100vw"
          className="h-auto w-full"
        />
      </div>
      <div className="md:pt-8">
        <h1 className="text-3xl font-semibold tracking-tight">{product.name}</h1>
        <p className="mt-2 text-xl tabular-nums">{formatPrice(product.priceCents)}</p>

        <p className="mt-8 mb-2 text-sm">
          <span className="font-medium">Colour:</span> {color.name}
        </p>
        <ColorSwatches
          product={product}
          value={color}
          onChange={(next) => {
            setColorName(next.name);
            setStatus("idle");
          }}
        />

        <p id="size-label" className="mt-6 mb-2 text-sm font-medium">
          Size
        </p>
        <div role="group" aria-labelledby="size-label" className="flex flex-wrap gap-2">
          {color.variants.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.size === size}
              disabled={option.stock === 0}
              title={option.stock === 0 ? "Out of stock" : undefined}
              onClick={() => {
                setSize(option.size);
                setStatus("idle");
              }}
              className="h-11 min-w-11 cursor-pointer rounded-lg border border-neutral-300 px-4 text-sm hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-white disabled:text-neutral-400 disabled:line-through"
            >
              {option.size}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={add}
          disabled={isFull}
          className="mt-8 h-12 w-full cursor-pointer rounded-full bg-brand px-8 font-medium hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-neutral-200 sm:w-auto"
        >
          Add to cart
        </button>
        <p role="status" className="mt-3 min-h-6 text-sm">
          {status === "needs-size" && "Choose a size first."}
          {status === "added" && (
            <>
              Added to your cart.{" "}
              <Link href="/cart" className="font-medium underline">
                View cart
              </Link>
            </>
          )}
          {limit === 0 && "Out of stock in this colour and size."}
          {isFull && limit > 0 && ` That's all you can add of this one (${limit}).`}
        </p>
      </div>
    </div>
  );
};

export default ProductDetails;
