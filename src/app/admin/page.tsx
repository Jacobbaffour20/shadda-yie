import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import OrderStatus from "@/components/admin/OrderStatus";
import { getDatabase } from "@/db";
import { listOrders } from "@/db/admin";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ page?: string | string[] }> };

const OrdersPage = async ({ searchParams }: Props) => {
  await requireAdmin();
  const requested = Number((await searchParams).page);
  const page =
    Number.isInteger(requested) && requested > 0 && requested < 1_000_000 ? requested : 1;
  const { orders, hasMore } = await listOrders(await getDatabase(), page);

  return (
    <>
      <AdminHeader title="Orders" section="orders" />
      {orders.length === 0 ? (
        <p>{page === 1 ? "No orders yet." : "No more orders."}</p>
      ) : (
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/admin/orders/${order.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-2 py-4 hover:bg-neutral-50 sm:grid-cols-[4rem_1fr_11rem_9rem_6rem]"
              >
                <span className="font-medium">#{order.id}</span>
                <span className="order-3 min-w-0 truncate sm:order-none">{order.name}</span>
                <span className="order-5 text-sm text-neutral-600 sm:order-none">
                  {formatDate(order.createdAt)}
                </span>
                <span className="order-2 justify-self-end sm:order-none sm:justify-self-start">
                  <OrderStatus status={order.status} />
                </span>
                <span className="order-4 text-right tabular-nums sm:order-none">
                  {formatPrice(order.totalCents)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Order pages" className="mt-6 flex justify-between text-sm">
        {page > 1 ? (
          <Link href={`/admin?page=${page - 1}`} className="py-2 underline">
            Newer orders
          </Link>
        ) : (
          <span />
        )}
        {hasMore && (
          <Link href={`/admin?page=${page + 1}`} className="py-2 underline">
            Older orders
          </Link>
        )}
      </nav>
    </>
  );
};

export default OrdersPage;
