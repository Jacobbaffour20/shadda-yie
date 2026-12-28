"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ColorSwatches from "@/components/ColorSwatches";
import { sizesFor, type Product, type ProductColor } from "@/data/products";
import { addToCart, MAX_QUANTITY, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

type Props = {
  product: Product;
  initialColor: ProductColor;
};

type Status = "idle" | "needs-size" | "added";

const ProductDetails = ({ product, initialColor }: Props) => {
  const [color, setColor] = useState(initialColor);
  const [size, setSize] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const cart = useCart();

  const inCart =
    cart?.find(
      (item) =>
        item.productId === product.id &&
        item.color === color.name &&
        item.size === size,
    )?.quantity ?? 0;
  const isFull = inCart >= MAX_QUANTITY;

  const add = () => {
    if (!size) {
      setStatus("needs-size");
      return;
    }
    addToCart({ productId: product.id, color: color.name, size, quantity: 1 });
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
        <p className="mt-2 text-xl tabular-nums">{formatPrice(product.price)}</p>

        <p className="mt-8 mb-2 text-sm">
          <span className="font-medium">Colour:</span> {color.name}
        </p>
        <ColorSwatches
          product={product}
          value={color}
          onChange={(next) => {
            setColor(next);
            setStatus("idle");
          }}
        />

        <p id="size-label" className="mt-6 mb-2 text-sm font-medium">
          Size
        </p>
        <div role="group" aria-labelledby="size-label" className="flex flex-wrap gap-2">
          {sizesFor(product).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === size}
              onClick={() => {
                setSize(option);
                setStatus("idle");
              }}
              className="h-11 min-w-11 cursor-pointer rounded-lg border border-neutral-300 px-4 text-sm hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
            >
              {option}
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
          {isFull && ` You can add up to ${MAX_QUANTITY} of each item.`}
        </p>
      </div>
    </div>
  );
};

export default ProductDetails;
