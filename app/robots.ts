import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const site = config.siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/order/", "/t/", "/host/"] },
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
