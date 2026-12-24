import Link from "next/link";

import { getAllProducts } from "@/components/get-api-data/product";
import { getCategories } from "@/components/get-api-data/category";
import CategoryCarouselArea from "@/components/Home/Categories/CategoryCarouselArea";
import ShopClient from "@/components/Shop/ShopClient";

type Props = { category?: string; q?: string; brand?: string };

export default async function ShopView({ category = "", q = "", brand = "" }: Props) {
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getCategories(),
  ]);

  return (
    <div className="pt-35 lg:pt-28 pb-20">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 xl:px-0">
        <div className="mb-6 border-b border-gray-3 pb-4">
          <CategoryCarouselArea compact categories={categories} />
        </div>
        {q && (
          <p className="mb-6 text-dark">
            Results for <strong>{q}</strong>.{" "}
            <Link className="underline" href="/shop">
              Clear search
            </Link>
          </p>
        )}
        <ShopClient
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
