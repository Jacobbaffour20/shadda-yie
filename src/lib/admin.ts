import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDatabase } from "@/db";
import { adminSessions } from "@/db/schema";
import { createLoginLimit } from "@/lib/login-limit";
import { isPasswordHash, verifyPassword } from "@/lib/password";
import { isOnRailway } from "@/lib/railway";

const COOKIE = "shadda-yie-admin";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const passwordHash = () => {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  return isPasswordHash(hash) ? hash : null;
};

export const isAdminSetUp = () => passwordHash() !== null;

// Keyed with the password hash, so changing the password ends every session.
const hashToken = (token: string, key: string) =>
  createHmac("sha256", key).update(token).digest("hex");

export const isAdmin = cache(async () => {
  const key = passwordHash();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!key || !token) return false;

  const db = await getDatabase();
  const [session] = await db
    .select({ expiresAt: adminSessions.expiresAt })
    .from(adminSessions)
    .where(
      and(
        eq(adminSessions.tokenHash, hashToken(token, key)),
        gt(adminSessions.expiresAt, new Date()),
      ),
    );
  return Boolean(session);
});

/** Call this first in every admin page and action. A layout alone doesn't protect them. */
export const requireAdmin = async () => {
  if (!(await isAdmin())) redirect("/admin/login");
};

// Kept on globalThis, because the dev server reloads this file when code changes.
const shared = globalThis as typeof globalThis & {
  shaddaLoginLimit?: ReturnType<typeof createLoginLimit>;
};
const loginLimit = (shared.shaddaLoginLimit ??= createLoginLimit());

/** Only Railway's own header is trusted. Elsewhere a visitor could send a fake one. */
const visitorAddress = async () =>
  (isOnRailway() && (await headers()).get("x-real-ip")) || "unknown";

/** Returns an error message, or `null` once logged in. */
export const logIn = async (password: string) => {
  const key = passwordHash();
  if (!key) return "No admin password has been set yet.";

  const address = await visitorAddress();
  // Counted before checking, so many guesses at once can't slip through.
  if (!loginLimit.tryAttempt(address)) {
    return "Too many wrong passwords. Wait 15 minutes and try again.";
  }
  if (password.length > 1000 || !(await verifyPassword(password, key))) {
    return "Wrong password.";
  }
  loginLimit.clear(address);

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_MS);
  const db = await getDatabase();
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date()));
  await db.insert(adminSessions).values({ tokenHash: hashToken(token, key), expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });
  return null;
};

export const logOut = async () => {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  const key = passwordHash();
  if (token && key) {
    const db = await getDatabase();
    await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashToken(token, key)));
  }
  store.delete(COOKIE);
};
