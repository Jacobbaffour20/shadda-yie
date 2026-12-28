"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

const CartLink = () => {
  const count = useCart()?.reduce((total, item) => total + item.quantity, 0) ?? 0;

  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-neutral-100"
    >
      Cart
      {count > 0 && (
        <span className="min-w-6 rounded-full bg-ink px-1.5 text-center text-xs leading-6 text-white tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
};

export default CartLink;
