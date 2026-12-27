export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/account",
        "/dashboard",
        "/reset",
        "/verify",
      ],
    },
    sitemap: new URL(
      "/sitemap.xml",
      process.env.APP_URL || "http://localhost:3000",
    ).href,
  };
}
