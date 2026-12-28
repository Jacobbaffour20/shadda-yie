import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { claimDatabase, dataDir } from "./location.ts";
import { seed } from "./seed.ts";

/** Opens a database, brings its tables up to date and adds the starter products. */
export const openDatabase = async (location?: string) => {
  const db = drizzle(await PGlite.create(location));
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  await seed(db);
  return db;
};

export type Database = ReturnType<typeof drizzle>;

// Kept on globalThis, because the dev server reloads this file when code changes.
const shared = globalThis as typeof globalThis & {
  shaddaDatabase?: Promise<Database>;
};

const open = async () => {
  claimDatabase();
  return openDatabase(dataDir);
};

export const getDatabase = () =>
  (shared.shaddaDatabase ??= open().catch((error) => {
    // Try again on the next request.
    shared.shaddaDatabase = undefined;
    throw error;
  }));
