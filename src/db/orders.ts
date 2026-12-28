import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { MAX_QUANTITY } from "../lib/catalogue.ts";
import type { Database } from "./index.ts";
import { orderItems, orders, productColors, products, variants } from "./schema.ts";

const MAX_ID = 2_147_483_647;
/** Orders are only paid on delivery, so this stops one from taking all the stock. */
const MAX_ITEMS_PER_ORDER = 20;

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `Enter your ${label}.`).max(max, `That ${label} is too long.`);

const customerSchema = z.object({
  name: requiredText("name", 100),
  email: z.string().trim().max(254).pipe(z.email("Enter a valid email address.")),
  phone: z
    .string()
    .trim()
    .max(30, "That phone number is too long.")
    .refine(
      (phone) => /^\+?[\d\s().-]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g, "")),
      "Enter a valid phone number.",
    ),
  address: requiredText("address", 200),
  city: requiredText("city", 100),
  postalCode: z.string().trim().max(20, "That postal code is too long."),
  country: requiredText("country", 100),
});

const orderSchema = z.object({
  requestId: z.string().regex(/^[0-9a-f]{32}$/),
  /** What the customer was shown. It is only compared, never charged. */
  expectedTotalCents: z.int(),
  items: z
    .array(
      z.object({
        variantId: z.int().positive().max(MAX_ID),
        quantity: z.int().min(1).max(MAX_QUANTITY),
      }),
    )
    .min(1)
    .max(100)
    .refine(
      (items) => new Set(items.map((item) => item.variantId)).size === items.length,
    ),
  customer: customerSchema,
});

export type OrderRequest = z.input<typeof orderSchema>;
export type CustomerField = keyof OrderRequest["customer"];

export type OrderResult =
  | {
      ok: true;
      orderId: string;
      /** `false` when the same request was already saved earlier. */
      isNew: boolean;
    }
  | {
      ok: false;
      message: string;
      fields?: Partial<Record<CustomerField, string>>;
    };

/** Cancels the whole order and tells the customer why. */
class OrderProblem extends Error {}

export const createOrder = async (
  db: Database,
  request: unknown,
): Promise<OrderResult> => {
  const parsed = orderSchema.safeParse(request);
  if (!parsed.success) {
    const fields: Partial<Record<CustomerField, string>> = {};
    for (const { path, message } of parsed.error.issues) {
      if (path[0] === "customer" && path[1]) {
        fields[path[1] as CustomerField] ??= message;
      }
    }
    return Object.keys(fields).length > 0
      ? { ok: false, message: "Check the highlighted fields.", fields }
      : { ok: false, message: "Something is wrong with your cart. Check it and try again." };
  }

  const { requestId, expectedTotalCents, items, customer } = parsed.data;
  if (items.reduce((total, { quantity }) => total + quantity, 0) > MAX_ITEMS_PER_ORDER) {
    return {
      ok: false,
      message: `One order can have up to ${MAX_ITEMS_PER_ORDER} items. Remove some from your cart.`,
    };
  }

  const findExisting = async (source: Pick<Database, "select">) => {
    const [order] = await source
      .select({ orderId: orders.publicId })
      .from(orders)
      .where(eq(orders.requestId, requestId));
    return order;
  };

  try {
    const saved = await db.transaction(async (tx) => {
      const existing = await findExisting(tx);
      if (existing) return { ...existing, isNew: false };

      const found = await tx
        .select({
          variantId: variants.id,
          size: variants.size,
          color: productColors.name,
          productName: products.name,
          unitPriceCents: products.priceCents,
        })
        .from(variants)
        .innerJoin(productColors, eq(productColors.id, variants.colorId))
        .innerJoin(products, eq(products.id, productColors.productId))
        .where(
          and(
            inArray(variants.id, items.map((item) => item.variantId)),
            eq(products.isHidden, false),
          ),
        )
        // Always in the same order, so that two orders can't block each other.
        .orderBy(asc(variants.id));

      if (found.length !== items.length) {
        throw new OrderProblem("Something in your cart is no longer sold. Check your cart.");
      }

      const quantities = new Map(items.map((item) => [item.variantId, item.quantity]));
      const lines = found.map((line) => ({
        ...line,
        quantity: quantities.get(line.variantId)!,
      }));
      const totalCents = lines.reduce(
        (total, line) => total + line.unitPriceCents * line.quantity,
        0,
      );
      if (totalCents !== expectedTotalCents) {
        throw new OrderProblem("The price has changed. Check the new total and try again.");
      }

      const [order] = await tx
        .insert(orders)
        .values({ ...customer, requestId, totalCents })
        .onConflictDoNothing({ target: orders.requestId })
        .returning({ id: orders.id, orderId: orders.publicId });
      // The same request got here first, between the check above and now.
      if (!order) return { ...(await findExisting(tx))!, isNew: false };

      for (const line of lines) {
        // Checks and reduces stock in one step, so the last item can't be sold twice.
        const [updated] = await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} - ${line.quantity}` })
          .where(and(eq(variants.id, line.variantId), gte(variants.stock, line.quantity)))
          .returning({ id: variants.id });
        if (!updated) {
          throw new OrderProblem(
            `There isn't enough stock of ${line.productName} (${line.color}, ${line.size}). Check your cart.`,
          );
        }
      }

      await tx.insert(orderItems).values(lines.map((line) => ({ ...line, orderId: order.id })));
      return { orderId: order.orderId, isNew: true };
    });
    return { ok: true, ...saved };
  } catch (error) {
    if (error instanceof OrderProblem) return { ok: false, message: error.message };
    throw error;
  }
};

/** What the texts about a new order need. */
export const getOrderForTexts = async (db: Database, publicId: string) => {
  const [order] = await db
    .select({
      id: orders.id,
      publicId: orders.publicId,
      totalCents: orders.totalCents,
      name: orders.name,
      phone: orders.phone,
      city: orders.city,
    })
    .from(orders)
    .where(eq(orders.publicId, publicId));
  return order;
};

/** What the confirmation page shows. Leaves out personal details, as links get shared. */
export const getOrder = async (db: Database, publicId: string) => {
  if (!z.uuid().safeParse(publicId).success) return null;

  const [order] = await db
    .select({ id: orders.id, status: orders.status, totalCents: orders.totalCents })
    .from(orders)
    .where(eq(orders.publicId, publicId));
  if (!order) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.id));
  return { ...order, items };
};
