import { notFound } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import OrderActions from "@/components/admin/OrderActions";
import OrderStatus from "@/components/admin/OrderStatus";
import { getDatabase } from "@/db";
import { getFullOrder } from "@/db/admin";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

const OrderPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;
  const order = /^\d{1,9}$/.test(id)
    ? await getFullOrder(await getDatabase(), Number(id))
    : null;
  if (!order) notFound();

  return (
    <>
      <AdminHeader title={`Order #${order.id}`} section="orders">
        <OrderStatus status={order.status} />
      </AdminHeader>
      <div className="grid gap-10 md:grid-cols-[1fr_18rem]">
        <section aria-labelledby="items">
          <h2 id="items" className="font-semibold">
            Items
          </h2>
          <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-4">
                <div>
                  <p className="font-medium">{item.productName}</p>
                  <p className="mt-1 text-sm text-neutral-600">
                    {item.color}, size {item.size}, quantity {item.quantity}
                  </p>
                </div>
                <p className="tabular-nums">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between text-lg font-semibold">
            <p>{order.status === "awaiting_delivery" ? "Cash to collect" : "Total"}</p>
            <p className="tabular-nums">{formatPrice(order.totalCents)}</p>
          </div>
          <OrderActions key={order.status} id={order.id} status={order.status} />
        </section>
        <section aria-labelledby="customer" className="text-sm">
          <h2 id="customer" className="text-base font-semibold">
            Customer
          </h2>
          <address className="mt-3 leading-6 wrap-anywhere not-italic">
            {order.name}
            <br />
            {order.address}
            <br />
            {[order.city, order.postalCode].filter(Boolean).join(", ")}
            <br />
            {order.country}
          </address>
          {order.phone && (
            <p className="mt-3">
              <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className="underline">
                {order.phone}
              </a>
            </p>
          )}
          <p className="mt-3 wrap-anywhere">{order.email}</p>
          <p className="mt-6 text-neutral-600">Placed {formatDate(order.createdAt)}</p>
        </section>
      </div>
    </>
  );
};

export default OrderPage;
