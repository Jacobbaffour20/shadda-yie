import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductDetails from "@/components/ProductDetails";
import { getProduct } from "@/data/products";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ color?: string | string[] }>;
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const product = getProduct(Number((await params).id));
  return { title: product ? `${product.name} | Shadda Yie` : "Not found | Shadda Yie" };
};

const ProductPage = async ({ params, searchParams }: Props) => {
  const product = getProduct(Number((await params).id));
  if (!product) notFound();

  const { color } = await searchParams;
  const initialColor =
    product.colors.find(({ name }) => name === color) ?? product.colors[0];

  return (
    <main className="mx-auto max-w-5xl px-4 pt-6 pb-20 sm:px-6">
      <Link href="/#products" className="mb-6 inline-block py-2 text-sm hover:underline">
        ← All products
      </Link>
      <ProductDetails
        key={`${product.id}-${initialColor.name}`}
        product={product}
        initialColor={initialColor}
      />
    </main>
  );
};

export default ProductPage;
