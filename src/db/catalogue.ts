import { asc, eq } from "drizzle-orm";
import { sizeRank, type Product } from "../lib/catalogue.ts";
import type { Database } from "./index.ts";
import { productColors, products, variants } from "./schema.ts";

export const listProducts = async (
  db: Database,
  { includeHidden = false } = {},
): Promise<Product[]> => {
  const rows = await db
    .select({ product: products, color: productColors, variant: variants })
    .from(products)
    .innerJoin(productColors, eq(productColors.productId, products.id))
    .innerJoin(variants, eq(variants.colorId, productColors.id))
    .where(includeHidden ? undefined : eq(products.isHidden, false))
    .orderBy(asc(products.id), asc(productColors.id), asc(variants.id));

  const list: Product[] = [];
  for (const { product, color, variant } of rows) {
    let current = list.at(-1);
    if (current?.id !== product.id) {
      current = { ...product, colors: [] };
      list.push(current);
    }
    let currentColor = current!.colors.at(-1);
    if (currentColor?.id !== color.id) {
      const { id, name, hex, image } = color;
      currentColor = { id, name, hex, image, variants: [] };
      current!.colors.push(currentColor);
    }
    const { id, size, stock } = variant;
    currentColor!.variants.push({ id, size, stock });
  }
  // A size added later would otherwise come last, such as S after XL.
  for (const color of list.flatMap(({ colors }) => colors)) {
    color.variants.sort((a, b) => sizeRank(a.size) - sizeRank(b.size));
  }
  return list;
};
