"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ColorSwatches from "@/components/ColorSwatches";
import type { Product } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";

const ProductCard = ({ product }: { product: Product }) => {
  const [color, setColor] = useState(product.colors[0]);

  return (
    <article>
      <Link
        href={`/products/${product.id}?color=${encodeURIComponent(color.name)}`}
        className="group block"
      >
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
          <h3 className="font-medium group-hover:underline">{product.name}</h3>
          <p className="tabular-nums">{formatPrice(product.priceCents)}</p>
        </div>
      </Link>
      <div className="mt-2">
        <ColorSwatches product={product} value={color} onChange={setColor} />
      </div>
    </article>
  );
};

export default ProductCard;
