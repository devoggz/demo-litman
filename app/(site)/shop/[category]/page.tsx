import type { Metadata } from "next";

import { notFound } from "next/navigation";

import ShopView from "../ShopView";

import { getCategories } from "@/components/get-api-data/category";

type Props = { params: Promise<{ category: string }> };

const find = async (slug: string) =>
  (await getCategories()).find((c) => String(c.slug) === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await find((await params).category);

  if (!category) return {};

  return {
    title: `${category.title} Prices in Kenya`,
    description: `Shop ${category.title} at Litman Technologies, Kakamega. See prices in KES and order on WhatsApp.`,
    alternates: { canonical: `/shop/${category.slug}` },
  };
}

export default async function ShopCategoryPage({ params }: Props) {
  const { category } = await params;

  if (!(await find(category))) notFound();

  return <ShopView category={category} />;
}
