import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup", "/privacy", "/terms"],
        disallow: ["/home", "/purchases", "/settings", "/api/"],
      },
    ],
    sitemap: "https://returnradar.anrix.tech/sitemap.xml",
  };
}
