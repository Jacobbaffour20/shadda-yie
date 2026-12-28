"use client";

import { useState } from "react";
import CategoryFilter, { type Filter } from "@/components/CategoryFilter";
import ProductCard from "@/components/ProductCard";
import { products } from "@/data/products";

const ProductList = () => {
  const [filter, setFilter] = useState<Filter>("All");
  const visible =
    filter === "All"
      ? products
      : products.filter((product) => product.category === filter);

  return (
    <section id="products" aria-labelledby="products-heading" className="scroll-mt-24">
      <div className="flex items-center justify-between gap-4">
        <h2 id="products-heading" className="text-2xl font-semibold tracking-tight">
          Products
        </h2>
        <CategoryFilter value={filter} onChange={setFilter} />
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
