import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = config.siteUrl();
  const { data } = await db().from("events").select("slug, starts_at").eq("published", true)
    .returns<{ slug: string; starts_at: string }[]>();
  const soon = Date.now() - 6 * 3600e3;
  return [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    { url: `${site}/partner`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site}/host`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ...(data || []).map((e) => {
      const upcoming = new Date(e.starts_at).getTime() >= soon;
      return { url: `${site}/e/${e.slug}`, changeFrequency: upcoming ? ("daily" as const) : ("yearly" as const), priority: upcoming ? 0.8 : 0.3 };
    }),
  ];
}
