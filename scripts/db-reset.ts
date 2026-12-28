// Deletes the local database, test orders included. Starting the site makes a new one.
import { rmSync } from "node:fs";
import { claimDatabase, dataDir } from "../src/db/location.ts";
import { isOnRailway } from "../src/lib/railway.ts";

try {
  if (isOnRailway()) throw new Error("This only resets the database on your own computer.");
  claimDatabase();
  rmSync(dataDir, { recursive: true, force: true });
  console.log("Local database deleted. It will be created again when the site next starts.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
