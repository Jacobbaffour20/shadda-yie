import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db";
import { getOrder } from "@/db/orders";
import type { OrderStatus } from "@/db/schema";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";
const states: Record<OrderStatus, { title: string; message: string }> = {
  awaiting_delivery: {
    title: "Order received",
    message:
      "Pay in cash when your order arrives. We may call you to arrange delivery. Save the link to this page to check on your order, as we don't send an email.",
  },
  delivered: { title: "Order delivered", message: "Your order was delivered and paid for. Thank you!" },
  cancelled: { title: "Order cancelled", message: "This order was cancelled, so there is nothing to pay." },
};

export const metadata: Metadata = {
  title: "Your order | Shadda Yie",
  robots: { index: false },
};

const OrderPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const order = await getOrder(await getDatabase(), (await params).id);
  if (!order) notFound();
  const { title, message } = states[order.status];

  return (
    <main className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="mt-2">Order number {order.id}</p>
      <p className="mt-4 rounded-lg bg-neutral-100 px-4 py-3 text-sm">
        {message}
      </p>
      <ul className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-4">
            <div>
              <p className="font-medium">{item.productName}</p>
              <p className="mt-1 text-sm text-neutral-600">
                {item.color}, size {item.size}, quantity {item.quantity}
              </p>
            </div>
            <p className="tabular-nums">{formatPrice(item.unitPriceCents * item.quantity)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-between text-lg font-semibold">
        <p>{order.status === "awaiting_delivery" ? "To pay on delivery" : "Total"}</p>
        <p className="tabular-nums">{formatPrice(order.totalCents)}</p>
      </div>
      <Link
        href="/#products"
        className="mt-8 inline-block rounded-full bg-brand px-6 py-3 font-medium hover:bg-brand-dark"
      >
        Keep shopping
      </Link>
    </main>
  );
};

export default OrderPage;
