"use client";

import { useEffect, useRef, useState } from "react";
import { categories, type Category } from "@/data/products";

export type Filter = "All" | Category;

const filters: Filter[] = ["All", ...categories];

type Props = {
  value: Filter;
  onChange: (filter: Filter) => void;
};

/** A row of buttons, collapsed into a hamburger menu below the `sm` breakpoint. */
const CategoryFilter = ({ value, onChange }: Props) => {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const select = (filter: Filter) => {
    onChange(filter);
    if (open) {
      setOpen(false);
      toggle.current?.focus();
    }
  };

  return (
    <div ref={container} className="relative">
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls="category-filter"
        aria-label={`Filter by category, showing ${value}`}
        onClick={() => setOpen(!open)}
        className="flex h-11 cursor-pointer items-center gap-3 rounded-full border border-neutral-300 px-4 text-sm sm:hidden"
      >
        {value}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d={open ? "M5 5l10 10M15 5L5 15" : "M3 5h14M3 10h14M3 15h14"} />
        </svg>
      </button>
      <div
        id="category-filter"
        role="group"
        aria-label="Filter by category"
        className={`${open ? "flex" : "hidden"} absolute top-full right-0 z-[5] mt-2 w-48 flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-2 shadow-lg sm:static sm:mt-0 sm:flex sm:w-auto sm:flex-row sm:gap-2 sm:rounded-none sm:border-0 sm:p-0 sm:shadow-none`}
      >
        {filters.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => select(option)}
            className="cursor-pointer rounded-lg px-4 py-3 text-left text-sm hover:bg-neutral-100 aria-pressed:bg-ink aria-pressed:text-white sm:rounded-full sm:border sm:border-neutral-300 sm:py-2 sm:hover:border-ink sm:hover:bg-transparent sm:aria-pressed:border-ink sm:aria-pressed:bg-ink"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryFilter;
