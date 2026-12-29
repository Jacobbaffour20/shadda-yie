"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { saveProductAction } from "@/app/admin/actions";
import { inputStyle, primaryButton, secondaryButton } from "@/components/admin/styles";
import type { AdminResult } from "@/db/admin";
import { STANDARD_SIZES, type Product } from "@/lib/catalogue";
import { parseHex } from "@/lib/format";

type ColorDraft = {
  key: number;
  id: number | null;
  name: string;
  /** As typed, so it may not be a valid code yet. */
  hex: string;
  image: string;
  /** What is typed in the stock boxes, by size. */
  stock: Record<string, string>;
  /** The stock when the form opened, by size. */
  previousStock: Record<string, number>;
};

type Props = { product?: Product; categories: string[] };

const labelStyle = "mb-1.5 block text-sm font-medium";

/** The list's last option. Real categories are never empty. */
const NEW_CATEGORY = "";

const parsePrice = (value: string) => {
  const match = value.trim().match(/^(\d{1,7})(?:\.(\d{1,2}))?$/);
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : NaN;
};

const ProductForm = ({ product, categories }: Props) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const nextKey = useRef(product?.colors.length ?? 1);

  const [category, setCategory] = useState(product?.category ?? categories[0]);

  const [sizes, setSizes] = useState(() => [
    ...new Set(product?.colors.flatMap((color) => color.variants.map(({ size }) => size)) ?? []),
  ]);
  // Unticked sizes stay in the list, so they can be ticked again.
  const [sizeOptions, setSizeOptions] = useState(() => [...new Set([...STANDARD_SIZES, ...sizes])]);
  const [newSize, setNewSize] = useState("");
  const [colors, setColors] = useState<ColorDraft[]>(
    () =>
      product?.colors.map(({ variants, ...color }, key) => ({
        ...color,
        key,
        stock: Object.fromEntries(variants.map(({ size, stock }) => [size, String(stock)])),
        previousStock: Object.fromEntries(variants.map(({ size, stock }) => [size, stock])),
      })) ?? [
        { key: 0, id: null, name: "", hex: "#808080", image: "", stock: {}, previousStock: {} },
      ],
  );

  const updateColor = (key: number, changes: Partial<ColorDraft>) =>
    setColors((current) =>
      current.map((color) => (color.key === key ? { ...color, ...changes } : color)),
    );

  const addSize = () => {
    const typed = newSize.trim();
    if (!typed) return;
    const listed = sizeOptions.find((option) => option.toLowerCase() === typed.toLowerCase());
    const size = listed ?? typed;
    const options = listed ? sizeOptions : [...sizeOptions, size];
    setSizeOptions(options);
    setSizes(options.filter((option) => option === size || sizes.includes(option)));
    setNewSize("");
    setError(null);
  };

  const upload = async (key: number, file: File) => {
    setUploading(key);
    setError(null);
    try {
      const body = new FormData();
      body.append("photo", file);
      const response = await fetch("/admin/photos", { method: "POST", body });
      const result: { image?: string; message?: string } = await response.json();
      if (result.image) updateColor(key, { image: result.image });
      else setError(result.message ?? "The photo couldn't be added.");
    } catch {
      setError("The photo couldn't be added. Try again.");
    } finally {
      setUploading(null);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    const form = new FormData(event.currentTarget);
    const priceCents = parsePrice(String(form.get("price")));
    if (Number.isNaN(priceCents)) {
      setError("Enter a price, such as 29.00.");
      return;
    }
    const newCategory = String(form.get("new-category") ?? "").trim();
    const input = {
      id: product?.id ?? null,
      name: String(form.get("name")),
      // Typing one that is already listed uses the listed spelling.
      category:
        category ||
        (categories.find((option) => option.toLowerCase() === newCategory.toLowerCase()) ??
          newCategory),
      priceCents,
      isHidden: form.get("visible") === null,
      colors: colors.map(({ id, name, hex, image, stock, previousStock }) => ({
        id,
        name,
        hex: parseHex(hex) ?? hex,
        image,
        variants: sizes.map((size) => ({
          size,
          stock: Number(stock[size] || 0),
          previousStock: previousStock[size] ?? null,
        })),
      })),
    };

    startTransition(async () => {
      let result: AdminResult;
      try {
        result = await saveProductAction(input);
      } catch {
        result = { ok: false, message: "The product wasn't saved. Check your connection and try again." };
      }
      if (result.ok) router.push("/admin/products");
      else setError(result.message);
    });
  };

  return (
    <form onSubmit={submit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="name" className={labelStyle}>
            Name
          </label>
          <input id="name" name="name" required maxLength={100} defaultValue={product?.name} className={inputStyle} />
        </div>
        <div>
          <label htmlFor="category" className={labelStyle}>
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={inputStyle}
          >
            {categories.map((option) => (
              <option key={option}>{option}</option>
            ))}
            <option value={NEW_CATEGORY}>New category…</option>
          </select>
          {category === NEW_CATEGORY && (
            <input
              name="new-category"
              aria-label="New category name"
              placeholder="New category name"
              required
              maxLength={50}
              className={`mt-3 ${inputStyle}`}
            />
          )}
        </div>
        <div>
          <label htmlFor="price" className={labelStyle}>
            Price in cedis (GH₵)
          </label>
          <input
            id="price"
            name="price"
            required
            inputMode="decimal"
            placeholder="29.00"
            defaultValue={product && (product.priceCents / 100).toFixed(2)}
            className={inputStyle}
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
          <input
            type="checkbox"
            name="visible"
            defaultChecked={!product?.isHidden}
            className="size-5 accent-ink"
          />
          Show in the shop
        </label>
      </div>

      <h2 className="mt-10 text-xl font-semibold">Sizes</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {sizeOptions.map((size) => (
          <li key={size}>
            <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-neutral-300 px-3 text-sm hover:border-ink has-checked:border-ink has-checked:bg-neutral-100">
              <input
                type="checkbox"
                aria-label={`Size ${size}`}
                checked={sizes.includes(size)}
                onChange={({ target }) =>
                  setSizes(
                    sizeOptions.filter((option) =>
                      option === size ? target.checked : sizes.includes(option),
                    ),
                  )
                }
                className="size-5 accent-ink"
              />
              {size}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-end gap-3">
        <div className="w-40">
          <label htmlFor="new-size" className={labelStyle}>
            Other size
          </label>
          <input
            id="new-size"
            value={newSize}
            placeholder="US 9"
            maxLength={20}
            onChange={(event) => setNewSize(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              addSize();
            }}
            className={inputStyle}
          />
        </div>
        <button type="button" onClick={addSize} className={secondaryButton}>
          Add size
        </button>
      </div>

      <h2 className="mt-10 text-xl font-semibold">Colours and stock</h2>
      <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200">
        {colors.map((color, index) => {
          const label = color.name || `colour ${index + 1}`;
          return (
            <li key={color.key} className="flex flex-col gap-5 py-6 sm:flex-row">
              <div className="w-32 shrink-0">
                <div className="flex aspect-[2/3] items-center justify-center overflow-hidden rounded-lg bg-neutral-100 text-sm text-neutral-600">
                  {color.image ? (
                    <Image
                      src={color.image}
                      alt={`Photo of ${label}`}
                      width={800}
                      height={1200}
                      sizes="128px"
                      className="size-full object-cover"
                    />
                  ) : (
                    "No photo"
                  )}
                </div>
                <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-neutral-300 px-3 text-sm hover:border-ink has-focus-visible:outline-2">
                  {uploading === color.key ? "Adding…" : color.image ? "Change photo" : "Add photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label={`Photo for ${label}`}
                    disabled={uploading !== null}
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void upload(color.key, file);
                    }}
                  />
                </label>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-end gap-3">
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`color-${color.key}`} className={labelStyle}>
                      Colour name
                    </label>
                    <input
                      id={`color-${color.key}`}
                      required
                      maxLength={50}
                      value={color.name}
                      onChange={(event) => updateColor(color.key, { name: event.target.value })}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label htmlFor={`hex-${color.key}`} className={labelStyle}>
                      Hex code
                    </label>
                    <div className="flex gap-2">
                      <input
                        id={`hex-${color.key}`}
                        required
                        maxLength={20}
                        placeholder="#1f5a45"
                        spellCheck={false}
                        autoComplete="off"
                        value={color.hex}
                        onChange={(event) => updateColor(color.key, { hex: event.target.value })}
                        className={`${inputStyle} max-w-28`}
                      />
                      <input
                        type="color"
                        aria-label={`Pick the hex code of ${label}`}
                        value={parseHex(color.hex) ?? "#ffffff"}
                        onChange={(event) => updateColor(color.key, { hex: event.target.value })}
                        className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-neutral-400 bg-white p-1"
                      />
                    </div>
                  </div>
                </div>
                <fieldset className="mt-5">
                  <legend className={labelStyle}>Stock</legend>
                  {sizes.length === 0 && (
                    <p className="text-sm text-neutral-600">Tick a size above to set its stock.</p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {sizes.map((size) => (
                      <label key={size} className="w-20 text-sm">
                        <span className="mb-1 block truncate text-neutral-600">{size}</span>
                        <input
                          type="number"
                          min={0}
                          max={100000}
                          step={1}
                          aria-label={`Stock of ${label}, size ${size}`}
                          value={color.stock[size] ?? "0"}
                          onChange={(event) =>
                            updateColor(color.key, {
                              stock: { ...color.stock, [size]: event.target.value },
                            })
                          }
                          className={inputStyle}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
                {colors.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setColors(colors.filter(({ key }) => key !== color.key))}
                    className="mt-3 cursor-pointer py-2 text-sm underline"
                  >
                    Remove {label}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() =>
          setColors([
            ...colors,
            {
              key: nextKey.current++,
              id: null,
              name: "",
              hex: "#808080",
              image: "",
              stock: {},
              previousStock: {},
            },
          ])
        }
        className={`mt-4 ${secondaryButton}`}
      >
        Add colour
      </button>

      <p role="alert" className="mt-8 min-h-6 text-sm text-red-700">
        {error}
      </p>
      <div className="mt-2 flex gap-3">
        <button type="submit" disabled={isPending || uploading !== null} className={primaryButton}>
          {isPending ? "Saving…" : "Save product"}
        </button>
        <Link href="/admin/products" className={secondaryButton}>
          Discard changes
        </Link>
      </div>
    </form>
  );
};

export default ProductForm;
