/** The site's own address, for links in texts. Railway provides the live one. */
export const siteUrl = () =>
  process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : "http://localhost:3000";
