import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { isOnRailway } from "../lib/railway.ts";

const volume = process.env.RAILWAY_VOLUME_MOUNT_PATH;

/**
 * On Railway this is the attached volume. Elsewhere it is outside the project, because
 * OneDrive syncing a live database can corrupt it.
 */
const root = process.env.SHADDA_DB_DIR ?? volume ?? path.join(homedir(), ".shadda-yie");

export const dataDir = path.join(root, "postgres");
export const uploadsDir = path.join(root, "uploads");
const lockFile = path.join(root, "in-use.lock");

const isRunning = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
};

/** The local database breaks if two programs open it, so the first one claims it. */
export const claimDatabase = () => {
  if (isOnRailway()) {
    if (!volume) {
      throw new Error("Attach a volume in Railway first, or every deploy would erase the shop's data.");
    }
    // Railway never runs two copies with one volume. A lock left by a crash would only
    // get in the way, because a new container reuses the same process numbers.
    return;
  }

  mkdirSync(root, { recursive: true });

  for (;;) {
    try {
      writeFileSync(lockFile, String(process.pid), { flag: "wx" });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }

    const owner = Number(readFileSync(lockFile, "utf8"));
    if (owner === process.pid) return;
    if (owner && isRunning(owner)) {
      throw new Error(
        `The local database is already in use by process ${owner}. ` +
          `Stop the other dev server and refresh. If there isn't one, delete ${lockFile}.`,
      );
    }
    rmSync(lockFile, { force: true });
  }

  process.once("exit", () => rmSync(lockFile, { force: true }));
};
