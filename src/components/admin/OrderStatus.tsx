import type { OrderStatus as Status } from "@/db/schema";

const styles: Record<Status, { label: string; className: string }> = {
  awaiting_delivery: { label: "To deliver", className: "bg-amber-100 text-amber-950" },
  delivered: { label: "Delivered and paid", className: "bg-green-100 text-green-950" },
  cancelled: { label: "Cancelled", className: "bg-neutral-200 text-neutral-800" },
};

const OrderStatus = ({ status }: { status: Status }) => {
  const { label, className } = styles[status];
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${className}`}>
      {label}
    </span>
  );
};

export default OrderStatus;
