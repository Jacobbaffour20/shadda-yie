import "server-only";
import { headers } from "next/headers";
import { isOnRailway } from "@/lib/railway";

/**
 * The visitor's network address, or `null` when it can't be known. Only Railway's own
 * header is trusted. Elsewhere a visitor could send a fake one.
 */
export const visitorAddress = async () =>
  isOnRailway() ? ((await headers()).get("x-real-ip") ?? "unknown") : null;
