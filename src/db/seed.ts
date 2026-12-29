import { sql } from "drizzle-orm";
import type { Database } from "./index.ts";
import { productColors, products as productsTable, variants } from "./schema.ts";

type SeedProduct = {
  name: string;
  category: "T-shirts" | "Hoodies" | "Shoes" | "Shirts";
  /** Price in pesewas: 2900 is GH₵29.00. */
  priceCents: number;
  colors: { name: string; hex: string; image: string }[];
};

// TODO: names, prices, sizes and stock are placeholders.
const STOCK_PER_SIZE = 10;

const sizesFor = (category: SeedProduct["category"]) =>
  category === "Shoes"
    ? ["US 7", "US 8", "US 9", "US 10", "US 11"]
    : ["S", "M", "L", "XL"];

const products: SeedProduct[] = [
  {
    name: "Oversized Cotton Tee",
    category: "T-shirts",
    priceCents: 2900,
    colors: [
      { name: "Grey", hex: "#6e6c70", image: "/products/1g.png" },
      { name: "Green", hex: "#66735f", image: "/products/1gr.png" },
      { name: "Purple", hex: "#5f5680", image: "/products/1p.png" },
    ],
  },
  {
    name: "Checked Hoodie",
    category: "Hoodies",
    priceCents: 5900,
    colors: [
      { name: "Grey", hex: "#7d7c78", image: "/products/2g.png" },
      { name: "Green", hex: "#6f8a63", image: "/products/2gr.png" },
    ],
  },
  {
    name: "Colour Block Hoodie",
    category: "Hoodies",
    priceCents: 6500,
    colors: [
      { name: "Navy", hex: "#34435e", image: "/products/3b.png" },
      { name: "Black", hex: "#26262a", image: "/products/3bl.png" },
      { name: "Green", hex: "#1f5a45", image: "/products/3gr.png" },
    ],
  },
  {
    name: "Relaxed Long Tee",
    category: "T-shirts",
    priceCents: 3200,
    colors: [
      { name: "Peach", hex: "#fba58c", image: "/products/4p.png" },
      { name: "Cream", hex: "#dfd9c3", image: "/products/4w.png" },
    ],
  },
  {
    name: "Classic Pullover Hoodie",
    category: "Hoodies",
    priceCents: 5500,
    colors: [
      { name: "Charcoal", hex: "#45484f", image: "/products/5bl.png" },
      { name: "Orange", hex: "#f27a16", image: "/products/5o.png" },
      { name: "Red", hex: "#ee2424", image: "/products/5r.png" },
    ],
  },
  {
    name: "Low-Top Court Sneakers",
    category: "Shoes",
    priceCents: 11000,
    colors: [
      { name: "Grey and blue", hex: "#8fa9cf", image: "/products/6g.png" },
      { name: "White and green", hex: "#1c4a45", image: "/products/6w.png" },
    ],
  },
  {
    name: "Mesh Running Shoes",
    category: "Shoes",
    priceCents: 8500,
    colors: [
      { name: "Grey", hex: "#b4b4b0", image: "/products/7g.png" },
      { name: "Pink", hex: "#e58f92", image: "/products/7p.png" },
    ],
  },
  {
    name: "Denim Overshirt",
    category: "Shirts",
    priceCents: 6900,
    colors: [
      { name: "Blue", hex: "#4d6c99", image: "/products/8b.png" },
      { name: "Green", hex: "#557571", image: "/products/8gr.png" },
    ],
  },
];

/** Fills a new database with the starter products. */
export const seed = (db: Database) =>
  db.transaction(async (tx) => {
    // Not just whether it is empty, or deleting every product would bring these back.
    const { rows } = await tx.execute<{ last: number | null }>(
      sql`select pg_sequence_last_value(pg_get_serial_sequence('products', 'id')::regclass) as last`,
    );
    if (rows[0].last !== null) return;

    for (const { colors, ...product } of products) {
      const [{ productId }] = await tx
        .insert(productsTable)
        .values(product)
        .returning({ productId: productsTable.id });

      for (const color of colors) {
        const [{ colorId }] = await tx
          .insert(productColors)
          .values({ ...color, productId })
          .returning({ colorId: productColors.id });

        await tx.insert(variants).values(
          sizesFor(product.category).map((size) => ({
            colorId,
            size,
            stock: STOCK_PER_SIZE,
          })),
        );
      }
    }
  });
