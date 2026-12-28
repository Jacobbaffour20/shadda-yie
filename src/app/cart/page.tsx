import type { Metadata } from "next";
import CartView from "@/components/CartView";
import { getDatabase } from "@/db";
import { listProducts } from "@/db/catalogue";
import { isCheckoutEnabled } from "@/lib/checkout";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your cart | Shadda Yie" };

const CartPage = async () => {
  const products = await listProducts(await getDatabase());

  return (
    <main className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>
      <CartView products={products} checkoutEnabled={isCheckoutEnabled()} />
    </main>
  );
};

export default CartPage;
