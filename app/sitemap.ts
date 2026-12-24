import { localDB } from "@/app/lib/local-db/client";
import type { MetadataRoute } from "next";

import { prisma } from "@/app/lib/prisma";
import { siteUrl } from "@/config/url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    localDB.product.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ select: { slug: true } }),
  ]);

  return [
    { url: siteUrl },
    { url: `${siteUrl}/shop` },
    { url: `${siteUrl}/about` },
    ...["terms", "privacy", "refunds"].map((p) => ({ url: `${siteUrl}/${p}` })),
    ...categories.map((c) => ({ url: `${siteUrl}/shop/${c.slug}` })),
    ...products.map((p: any) => ({
      url: `${siteUrl}/products/${p.slug}`,
      lastModified: p.updatedAt,
    })),
  ];
}
