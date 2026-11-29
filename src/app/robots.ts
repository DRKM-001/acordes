import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Public song pages are the content worth indexing; everything personal stays out.
      {
        userAgent: "*",
        allow: ["/", "/songs/"],
        disallow: [
          "/setlists/",
          "/events/",
          "/manage",
          "/org/",
          "/join/",
          "/login",
          "/api/",
          "/songs/new",
          "/*/edit",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
