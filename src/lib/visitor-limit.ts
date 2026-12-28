import { isIPv6 } from "node:net";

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

/** Limits how often each visitor can do something. */
export const createVisitorLimit = (max: number, windowMs: number) => {
  const uses = new Map<string, number[]>();

  return {
    /** Counts one use, or returns `false` if this visitor has to wait. */
    tryUse: (address: string, now = Date.now()) => {
      for (const [key, times] of uses) {
        const recent = times.filter((time) => time > now - windowMs);
        if (recent.length) uses.set(key, recent);
        else uses.delete(key);
      }

      const key = visitorKey(address);
      const recent = uses.get(key) ?? [];
      if (recent.length >= max) return false;
      uses.set(key, [...recent, now]);
      return true;
    },
    /** Takes back the latest use. */
    undo: (address: string) => {
      uses.get(visitorKey(address))?.pop();
    },
    clear: (address: string) => {
      uses.delete(visitorKey(address));
    },
  };
};

export type VisitorLimit = ReturnType<typeof createVisitorLimit>;
