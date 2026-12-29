"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProductAction } from "@/app/admin/actions";
import { secondaryButton } from "@/components/admin/styles";

/** Sits in a wrapping row, and takes the full width while asking for confirmation. */
const DeleteProduct = ({ id, name }: { id: number; name: string }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = () =>
    startTransition(async () => {
      try {
        const result = await deleteProductAction(id);
        if (result.ok) router.refresh();
        else setError(result.message);
      } catch {
        setError("The product wasn't deleted. Check your connection and try again.");
      }
    });

  if (!isConfirming) {
    return (
      <button
        type="button"
        aria-label={`Delete ${name}`}
        onClick={() => setIsConfirming(true)}
        className="h-11 shrink-0 cursor-pointer px-3 text-sm text-red-700 underline"
      >
        Delete…
      </button>
    );
  }

  return (
    <div className="w-full px-2 pt-1 pb-4">
      <p className="mb-3 text-sm">
        Delete {name}, with all its colours and stock? Past orders are kept. This can&apos;t be undone.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={remove}
          className="h-11 cursor-pointer rounded-full bg-red-700 px-6 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Deleting…" : "Delete product"}
        </button>
        <button
          type="button"
          autoFocus
          disabled={isPending}
          onClick={() => {
            setIsConfirming(false);
            setError(null);
          }}
          className={secondaryButton}
        >
          Keep product
        </button>
      </div>
      <p role="alert" className="mt-3 text-sm text-red-700">
        {error}
      </p>
    </div>
  );
};

export default DeleteProduct;
