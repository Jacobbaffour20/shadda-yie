import { and, asc, desc, eq, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./index.ts";
import {
  orderItems,
  orders,
  productColors,
  products,
  variants,
  type OrderStatus,
} from "./schema.ts";

export const ORDERS_PER_PAGE = 50;

export const listOrders = async (db: Database, page: number) => {
  const rows = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.id))
    .limit(ORDERS_PER_PAGE + 1)
    .offset((page - 1) * ORDERS_PER_PAGE);
  return { orders: rows.slice(0, ORDERS_PER_PAGE), hasMore: rows.length > ORDERS_PER_PAGE };
};

export const getFullOrder = async (db: Database, id: number) => {
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, id))
    .orderBy(asc(orderItems.id));
  return { ...order, items };
};

/** What each status can change to. A cancelled order is final. */
const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  awaiting_delivery: ["delivered", "cancelled"],
  delivered: ["awaiting_delivery"],
  cancelled: [],
};

const statusChangeSchema = z.object({
  id: z.int().positive(),
  from: z.enum(["awaiting_delivery", "delivered", "cancelled"]),
  to: z.enum(["awaiting_delivery", "delivered", "cancelled"]),
});
export type StatusChange = z.input<typeof statusChangeSchema>;

export type AdminResult = { ok: true; id: number } | { ok: false; message: string };

export const changeOrderStatus = async (
  db: Database,
  change: unknown,
): Promise<AdminResult> => {
  const parsed = statusChangeSchema.safeParse(change);
  if (!parsed.success || !nextStatuses[parsed.data.from].includes(parsed.data.to)) {
    return { ok: false, message: "That change isn't possible." };
  }
  const { id, from, to } = parsed.data;

  return db.transaction(async (tx) => {
    // Only succeeds from the status that was on screen, so stock can't be returned twice.
    const [updated] = await tx
      .update(orders)
      .set({ status: to })
      .where(and(eq(orders.id, id), eq(orders.status, from)))
      .returning({ id: orders.id });
    if (!updated) {
      return { ok: false, message: "This order has already changed. Reload the page." };
    }

    if (to === "cancelled") {
      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, id))
        .orderBy(asc(orderItems.variantId));
      for (const { variantId, quantity } of items) {
        if (variantId === null) continue;
        await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} + ${quantity}` })
          .where(eq(variants.id, variantId));
      }
    }
    return { ok: true, id };
  });
};

const text = (label: string, max: number) =>
  z.string().trim().min(1, `Enter a ${label}.`).max(max, `That ${label} is too long.`);

const isUnique = (values: string[]) =>
  new Set(values.map((value) => value.toLowerCase())).size === values.length;

const idSchema = z.int().positive().max(2_147_483_647).nullable();
const stockSchema = z
  .int("Stock must be a whole number.")
  .min(0, "Stock can't be below 0.")
  .max(100_000, "That stock is too high.");

const productSchema = z.object({
  /** `null` for a new product. */
  id: idSchema,
  name: text("product name", 100),
  category: text("category", 50),
  priceCents: z
    .int("Enter a price, such as 29.00.")
    .min(1, "The price must be above 0.")
    .max(10_000_000, "The price can't be above GH₵100,000."),
  isHidden: z.boolean(),
  colors: z
    .array(
      z.object({
        id: idSchema,
        name: text("colour name", 50),
        hex: z.string().regex(/^#[0-9a-f]{6}$/i, "Enter a hex code for every colour, such as #1f5a45."),
        image: z
          .string()
          .regex(/^\/(products|uploads)\/[\w-]+\.\w+$/, "Add a photo for every colour."),
        variants: z
          .array(
            z.object({
              size: text("size", 20),
              stock: stockSchema,
              /** The stock shown when editing began, or `null` for a new size. */
              previousStock: stockSchema.nullable(),
            }),
          )
          .min(1, "Tick at least one size.")
          .max(30)
          .refine((list) => isUnique(list.map(({ size }) => size)), "Each size can only be used once."),
      }),
    )
    .min(1, "Add at least one colour.")
    .max(20, "A product can have up to 20 colours.")
    .refine((list) => isUnique(list.map(({ name }) => name)), "Each colour needs a different name."),
});
export type ProductInput = z.input<typeof productSchema>;

/** Also deletes its colours and stock. Past orders keep their own copy of what was bought. */
export const deleteProduct = async (db: Database, id: unknown): Promise<AdminResult> => {
  const parsed = idSchema.unwrap().safeParse(id);
  const [deleted] = parsed.success
    ? await db.delete(products).where(eq(products.id, parsed.data)).returning({ id: products.id })
    : [];
  return deleted
    ? { ok: true, id: deleted.id }
    : { ok: false, message: "This product no longer exists. Reload the page." };
};

/** Undoes the whole save and tells the admin why. */
class SaveProblem extends Error {}

export const saveProduct = async (db: Database, input: unknown): Promise<AdminResult> => {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id: editedId, colors, ...details } = parsed.data;

  try {
    const id = await db.transaction(async (tx) => {
      const [product] = editedId
        ? await tx
            .update(products)
            .set(details)
            .where(eq(products.id, editedId))
            .returning({ id: products.id })
        : await tx.insert(products).values(details).returning({ id: products.id });
      if (!product) throw new SaveProblem("This product no longer exists.");

      const keptIds = colors.flatMap((color) => color.id ?? []);
      await tx
        .delete(productColors)
        .where(and(eq(productColors.productId, product.id), notInArray(productColors.id, keptIds)));
      // Frees the old names first, so that two colours can swap names.
      await tx
        .update(productColors)
        .set({ name: sql`'~' || ${productColors.id}` })
        .where(eq(productColors.productId, product.id));

      for (const { id: colorId, variants: sizes, ...color } of colors) {
        const [saved] = colorId
          ? await tx
              .update(productColors)
              .set(color)
              .where(and(eq(productColors.id, colorId), eq(productColors.productId, product.id)))
              .returning({ id: productColors.id })
          : await tx
              .insert(productColors)
              .values({ ...color, productId: product.id })
              .returning({ id: productColors.id });
        if (!saved) throw new SaveProblem("A colour was removed while you were editing. Reload the page.");

        await tx.delete(variants).where(
          and(
            eq(variants.colorId, saved.id),
            notInArray(variants.size, sizes.map(({ size }) => size)),
          ),
        );
        const existing = new Set(
          (
            await tx
              .select({ size: variants.size })
              .from(variants)
              .where(eq(variants.colorId, saved.id))
          ).map(({ size }) => size),
        );

        for (const { size, stock, previousStock } of sizes) {
          if (!existing.has(size)) {
            await tx.insert(variants).values({ colorId: saved.id, size, stock });
            continue;
          }
          if (stock === previousStock) continue;
          // Refuses to overwrite sales made while the form was open.
          const [updated] = await tx
            .update(variants)
            .set({ stock })
            .where(
              and(
                eq(variants.colorId, saved.id),
                eq(variants.size, size),
                eq(variants.stock, previousStock ?? -1),
              ),
            )
            .returning({ id: variants.id });
          if (!updated) {
            throw new SaveProblem(
              `The stock of ${color.name}, ${size} changed while you were editing. Reload the page to see it.`,
            );
          }
        }
      }
      return product.id;
    });
    return { ok: true, id };
  } catch (error) {
    if (error instanceof SaveProblem) return { ok: false, message: error.message };
    throw error;
  }
};
