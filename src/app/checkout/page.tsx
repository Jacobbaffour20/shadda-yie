import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";
import { isCheckoutEnabled } from "@/lib/checkout";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout | Shadda Yie" };

const CheckoutPage = async () => {
  if (!isCheckoutEnabled()) notFound();
  const products = await listProducts(await getDatabase());

  return (
    <main className="mx-auto max-w-5xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>
      <CheckoutForm products={products} />
    </main>
  );
};

export default CheckoutPage;
