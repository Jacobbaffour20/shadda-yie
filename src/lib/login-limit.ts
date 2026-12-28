import { isIPv6 } from "node:net";

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

/**
 * One home or phone usually controls a whole block of IPv6 addresses (the first four
 * groups), so the block counts as one visitor.
 */
const visitorKey = (address: string) => {
  if (!isIPv6(address)) return address;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];

  const [start, end] = address.split("::").map((part) => part.split(":").filter(Boolean));
  const zeros = end ? Array<string>(8 - start.length - end.length).fill("0") : [];
  return [...start, ...zeros, ...(end ?? [])]
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(":");
};

/** Counts wrong passwords separately for each visitor. */
export const createLoginLimit = () => {
  const attempts = new Map<string, number[]>();

  return {
    /** Counts an attempt, or returns `false` if this visitor has to wait. */
    tryAttempt: (address: string, now = Date.now()) => {
      for (const [key, times] of attempts) {
        const recent = times.filter((time) => time > now - WINDOW_MS);
        if (recent.length) attempts.set(key, recent);
        else attempts.delete(key);
      }

      const key = visitorKey(address);
      const recent = attempts.get(key) ?? [];
      if (recent.length >= MAX_FAILURES) return false;
      attempts.set(key, [...recent, now]);
      return true;
    },
    clear: (address: string) => attempts.delete(visitorKey(address)),
  };
};
