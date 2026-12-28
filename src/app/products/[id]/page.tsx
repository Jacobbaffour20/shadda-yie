import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ProductDetails from "@/components/ProductDetails";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ color?: string | string[] }>;
};

// Cached so that the title and the page share one lookup.
const getProduct = cache(async (id: string) => {
  const products = await listProducts(await getDatabase());
  return products.find((product) => String(product.id) === id);
});

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const product = await getProduct((await params).id);
  return { title: product ? `${product.name} | Shadda Yie` : "Not found | Shadda Yie" };
};

const ProductPage = async ({ params, searchParams }: Props) => {
  const product = await getProduct((await params).id);
  if (!product) notFound();

  const { color } = await searchParams;
  const initialColor = product.colors.find(({ name }) => name === color)?.name;

  return (
    <main className="mx-auto max-w-5xl px-4 pt-6 pb-20 sm:px-6">
      <Link href="/#products" className="mb-6 inline-block py-2 text-sm hover:underline">
        ← All products
      </Link>
      <ProductDetails
        key={`${product.id}-${initialColor}`}
        product={product}
        initialColor={initialColor ?? product.colors[0].name}
      />
    </main>
  );
};

export default ProductPage;
