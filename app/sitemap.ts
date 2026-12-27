export default function sitemap() {
  return [
    "",
    "/courses",
    "/roadmap",
    "/projects",
    "/practice",
    "/tools",
    "/playground",
    "/interview",
    "/resources",
    "/about",
    "/faq",
    "/privacy",
    "/terms",
  ].map((p) => ({
    url: new URL(p || "/", process.env.APP_URL || "http://localhost:3000").href,
  }));
}
