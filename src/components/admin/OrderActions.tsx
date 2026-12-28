"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changeOrderStatusAction } from "@/app/admin/actions";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import type { OrderStatus } from "@/db/schema";

const OrderActions = ({ id, status }: { id: number; status: OrderStatus }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (to: OrderStatus) =>
    startTransition(async () => {
      try {
        const result = await changeOrderStatusAction({ id, from: status, to });
        setError(result.ok ? null : result.message);
        if (result.ok) router.refresh();
      } catch {
        setError("That didn't work. Check your connection and try again.");
      }
    });

  return (
    <div className="mt-8">
      {isConfirming ? (
        <>
          <p className="mb-3 text-sm">
            Cancel this order? Its items go back in stock. This can&apos;t be undone.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isPending}
              onClick={() => change("cancelled")}
              className="h-11 cursor-pointer rounded-full bg-red-700 px-6 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-wait disabled:opacity-60"
            >
              Cancel order
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsConfirming(false)}
              className={secondaryButton}
            >
              Keep order
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-3">
          {status === "awaiting_delivery" && (
            <>
              <button type="button" disabled={isPending} onClick={() => change("delivered")} className={primaryButton}>
                Mark as delivered and paid
              </button>
              <button type="button" disabled={isPending} onClick={() => setIsConfirming(true)} className={secondaryButton}>
                Cancel order…
              </button>
            </>
          )}
          {status === "delivered" && (
            <button type="button" disabled={isPending} onClick={() => change("awaiting_delivery")} className={secondaryButton}>
              Mark as not delivered
            </button>
          )}
        </div>
      )}
      <p role="alert" className="mt-3 text-sm text-red-700">
        {error}
      </p>
    </div>
  );
};

export default OrderActions;
