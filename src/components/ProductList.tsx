"use client";

import { useState } from "react";
import CategoryFilter from "@/components/CategoryFilter";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/catalogue";

const ALL = "All";

const ProductList = ({ products }: { products: Product[] }) => {
  const [filter, setFilter] = useState(ALL);
  const categories = [...new Set(products.map((product) => product.category))];
  const visible =
    filter === ALL
      ? products
      : products.filter((product) => product.category === filter);

  return (
    <section id="products" aria-labelledby="products-heading" className="scroll-mt-24">
      <div className="flex items-center justify-between gap-4">
        <h2 id="products-heading" className="text-2xl font-semibold tracking-tight">
          Products
        </h2>
        <CategoryFilter options={[ALL, ...categories]} value={filter} onChange={setFilter} />
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
        {visible.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ProductList;
