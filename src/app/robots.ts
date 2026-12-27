import type { MetadataRoute } from "next";

import { getSeoMetadata } from "@/lib/content";
import { getSiteBaseUrl } from "@/lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { canonicalUrl } = await getSeoMetadata();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: `${getSiteBaseUrl(canonicalUrl)}/sitemap.xml`,
  };
}
