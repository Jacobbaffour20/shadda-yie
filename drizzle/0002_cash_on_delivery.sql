ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'awaiting_delivery';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "phone" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "orders" SET "status" = 'awaiting_delivery' WHERE "status" = 'awaiting_payment';--> statement-breakpoint
UPDATE "orders" SET "status" = 'delivered' WHERE "status" = 'sent';
