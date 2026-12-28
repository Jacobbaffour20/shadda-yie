"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/data/products";

const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const ProductCard = ({ product }: { product: Product }) => {
  const [color, setColor] = useState(product.colors[0]);

  return (
    <article>
      <div className="overflow-hidden rounded-xl bg-neutral-100">
        <Image
          src={color.image}
          alt={`${product.name} in ${color.name.toLowerCase()}`}
          width={800}
          height={1200}
          sizes="(min-width: 1280px) 296px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="h-auto w-full"
        />
      </div>
      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-3">
        <h3 className="font-medium">{product.name}</h3>
        <p className="tabular-nums">{priceFormat.format(product.price)}</p>
      </div>
      <div
        role="group"
        aria-label={`${product.name} colours`}
        className="mt-2 -ml-1 flex"
      >
        {product.colors.map((option) => (
          <button
            key={option.name}
            type="button"
            title={option.name}
            aria-label={option.name}
            aria-pressed={option.name === color.name}
            onClick={() => setColor(option)}
            className="group cursor-pointer rounded-full p-1"
          >
            <span
              className="block size-6 rounded-full border-2 border-white ring-1 ring-neutral-300 group-aria-pressed:ring-2 group-aria-pressed:ring-ink"
              style={{ backgroundColor: option.hex }}
            />
          </button>
        ))}
      </div>
    </article>
  );
};

export default ProductCard;
