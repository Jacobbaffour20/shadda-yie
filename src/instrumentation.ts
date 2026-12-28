/**
 * Runs once when the server starts. The database is opened here and not by the first
 * page, because React's development tools fail on a page that is still opening it.
 */
export const register = async () => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDatabase } = await import("./db");
  await getDatabase().catch((error: unknown) => {
    // Pages try again, so freeing the database is enough to recover.
    console.error(error instanceof Error ? error.message : error);
  });
};
