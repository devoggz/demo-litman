import Link from "next/link";

import { getAllProducts } from "@/components/get-api-data/product";
import { getCategories } from "@/components/get-api-data/category";
import ShopWithSidebarClient from "@/components/Shop/ShopWithSidebarClient";

export default async function ShopWithSidebarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; brand?: string; category?: string }>;
}) {
  const { q = "", brand = "", category = "" } = await searchParams;
  const products = await getAllProducts();
  const categories = await getCategories();

  return (
    <div className="pt-35 lg:pt-28 pb-20">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 xl:px-0">
        {q && (
          <p className="mb-6 text-dark">
            Results for <strong>{q}</strong>.{" "}
            <Link className="underline" href="/shop-with-sidebar">
              Clear search
            </Link>
          </p>
        )}
        <ShopWithSidebarClient
          key={`${q}|${brand}|${category}`}
          categories={categories}
          initialBrands={brand ? [brand] : []}
          initialCategory={category || null}
          initialProducts={products}
          query={q}
        />
      </div>
    </div>
  );
}
