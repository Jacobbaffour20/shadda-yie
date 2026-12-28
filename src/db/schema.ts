import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => integer().primaryKey().generatedAlwaysAsIdentity();

export const products = pgTable(
  "products",
  {
    id: id(),
    name: text().notNull(),
    category: text().notNull(),
    priceCents: integer("price_cents").notNull(),
    /** Hidden products stay in the admin area but can't be seen or bought. */
    isHidden: boolean("is_hidden").notNull().default(false),
  },
  (table) => [check("products_price_not_negative", sql`${table.priceCents} >= 0`)],
);

export const productColors = pgTable(
  "product_colors",
  {
    id: id(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text().notNull(),
    hex: text().notNull(),
    image: text().notNull(),
  },
  (table) => [unique().on(table.productId, table.name)],
);

/** One colour in one size: the thing that is actually stocked and sold. */
export const variants = pgTable(
  "variants",
  {
    id: id(),
    colorId: integer("color_id")
      .notNull()
      .references(() => productColors.id, { onDelete: "cascade" }),
    size: text().notNull(),
    stock: integer().notNull(),
  },
  (table) => [
    unique().on(table.colorId, table.size),
    check("variants_stock_not_negative", sql`${table.stock} >= 0`),
  ],
);

/** Payment is in cash on delivery, so an order is delivered and paid at the same moment. */
export const orderStatuses = ["awaiting_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const orders = pgTable("orders", {
  id: id(),
  /** Used in links, because it can't be guessed the way 1, 2, 3 can. */
  publicId: uuid("public_id").notNull().unique().defaultRandom(),
  /** Sent by the browser, so that submitting twice makes only one order. */
  requestId: text("request_id").notNull().unique(),
  status: text({ enum: orderStatuses }).notNull().default("awaiting_delivery"),
  totalCents: integer("total_cents").notNull(),
  name: text().notNull(),
  email: text().notNull(),
  /** Empty only on orders from before it was asked for. */
  phone: text().notNull().default(""),
  address: text().notNull(),
  city: text().notNull(),
  /** May be empty, as many places have none. */
  postalCode: text("postal_code").notNull(),
  country: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Names and prices are copied, so later product changes don't rewrite old orders. */
export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: integer("variant_id").references(() => variants.id, {
      onDelete: "set null",
    }),
    productName: text("product_name").notNull(),
    color: text().notNull(),
    size: text().notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    index().on(table.orderId),
    check("order_items_quantity_positive", sql`${table.quantity} > 0`),
  ],
);

export const adminSessions = pgTable("admin_sessions", {
  /** A keyed hash of the login cookie, so a leaked database can't be used to log in. */
  tokenHash: text("token_hash").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
