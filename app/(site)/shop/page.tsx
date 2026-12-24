import type { Metadata } from "next";

import { redirect } from "next/navigation";

import ShopView from "./ShopView";

type Props = {
  searchParams: Promise<{ q?: string; brand?: string; category?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q, brand } = await searchParams;

  return {
    title: brand ? `${brand} Price in Kenya` : "Shop Phones, Laptops & Accessories",
    description: `Compare ${brand || "phone, laptop and accessory"} prices and order on WhatsApp from Litman Technologies, Kakamega.`,
    alternates: {
      canonical: brand ? `/shop?brand=${encodeURIComponent(brand)}` : "/shop",
    },
    // Search result pages stay out of Google
    robots: q ? { index: false } : undefined,
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const { q, brand, category } = await searchParams;

  // Old ?category= links move to the clean address
  if (category) redirect(`/shop/${encodeURIComponent(category)}`);

  return <ShopView brand={brand} q={q} />;
}
