import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { getAllProducts } from "@/components/get-api-data/product";
import { getCategories } from "@/components/get-api-data/category";
import ShopWithSidebarClient from "@/components/Shop/ShopWithSidebarClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCategories()).find((c) => String(c.slug) === slug);

  if (!category) return {};

  return {
    title: `${category.title} Prices in Kenya`,
    description: `Shop ${category.title} at Litman Technologies, Kakamega. See prices in KES and order on WhatsApp.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await getAllProducts();
  const categories = await getCategories();
  const current = categories.find((cat) => String(cat.slug) === slug);

  if (!current) notFound();

  return (
    <div className="pt-35 lg:pt-28 pb-20">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 xl:px-0">
        <h1 className="text-3xl font-bold text-dark mb-2">{current.title}</h1>
        <p className="text-dark-3 mb-8">{current.description}</p>
        <ShopWithSidebarClient
          key={slug}
          categories={categories}
          initialCategory={slug}
          initialProducts={products}
        />
      </div>
    </div>
  );
}
