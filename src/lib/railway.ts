/** Railway, the live host, sets this on everything it runs. */
export const isOnRailway = () => Boolean(process.env.RAILWAY_ENVIRONMENT_ID);
