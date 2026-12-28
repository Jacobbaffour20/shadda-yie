import "server-only";

/**
 * Checkout collects personal details but can't take payment yet, so a live site
 * keeps it off unless ENABLE_TEST_CHECKOUT is set to "true".
 */
export const isCheckoutEnabled = () =>
  process.env.NODE_ENV === "development" ||
  process.env.ENABLE_TEST_CHECKOUT === "true";
