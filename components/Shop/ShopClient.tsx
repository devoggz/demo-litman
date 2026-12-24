"use client";
import { useState } from "react";

import ProductItem from "@/components/Common/ProductItem";
import ShopSidebar, {
  brandOf,
  FilterState,
} from "@/components/Shop/ShopSidebar";
import { Product } from "@/types/product";
import { Category } from "@/types/category";

type Props = {
  initialProducts: Product[];
  categories: Category[];
  initialCategory?: string | null;
  initialBrands?: string[];
  query?: string;
};

const PRODUCTS_PER_PAGE = 9;

export default function ShopClient({
  initialProducts,
  categories,
  initialCategory = null,
  initialBrands = [],
  query = "",
}: Props) {
  const priceLimit = Math.max(250_000, ...initialProducts.map((p) => p.price));
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<FilterState>({
    selectedCategory: initialCategory,
    selectedBrands: initialBrands,
    minPrice: 0,
    maxPrice: priceLimit,
  });

  // Highest price first
  const filteredProducts = initialProducts
    .filter(
      (p) =>
        (!filters.selectedCategory ||
          String(p.category?.slug) === filters.selectedCategory) &&
        (!filters.selectedBrands.length ||
          filters.selectedBrands.includes(brandOf(p))) &&
        p.price >= filters.minPrice &&
        p.price <= filters.maxPrice &&
        query
          .toLowerCase()
          .split(/\s+/)
          .every((word) =>
            `${p.title} ${p.shortDescription} ${p.category?.title ?? ""}`
              .toLowerCase()
              .includes(word),
          ),
    )
    .sort((a, b) => b.price - a.price);

  const handleFilterChange = (next: FilterState) => {
    const params = new URLSearchParams();

    if (next.selectedBrands.length === 1)
      params.set("brand", next.selectedBrands[0]);
    if (query) params.set("q", query);
    const path = next.selectedCategory
      ? `/shop/${next.selectedCategory}`
      : "/shop";
    const search = params.toString();

    window.history.replaceState(null, "", search ? `${path}?${search}` : path);
    setFilters(next);
    setCurrentPage(1);
  };

  // Calculate pagination
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const endIndex = startIndex + PRODUCTS_PER_PAGE;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (currentPage > 3) {
        pages.push("...");
      }

      // Show pages around current page
      const startPage = Math.max(2, currentPage - 1);
      const endPage = Math.min(totalPages - 1, currentPage + 1);

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("...");
      }

      // Always show last page
      pages.push(totalPages);
    }

    return pages;
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of product grid
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8">
      {/* Sidebar */}
      <aside className="min-w-0 lg:col-span-3">
        <ShopSidebar
          categories={categories}
          filters={filters}
          priceLimit={priceLimit}
          products={initialProducts}
          onFilterChange={handleFilterChange}
        />
      </aside>

      {/* Main Content */}
      <main className="min-w-0 lg:col-span-9">
        <h1 className="mb-6 text-3xl font-bold text-dark">
          {categories.find((c) => String(c.slug) === filters.selectedCategory)
            ?.title ?? "All products"}
        </h1>

        {/* Sort Options */}
        {/*<div className="flex items-center justify-between mb-6">*/}
        {/*    <p className="text-sm text-dark-4">*/}
        {/*        Showing {startIndex + 1}-{Math.min(endIndex, filteredProducts.length)} of{" "}*/}
        {/*        {filteredProducts.length} products*/}
        {/*    </p>*/}
        {/*    <select*/}
        {/*        value={sortBy}*/}
        {/*        onChange={(e) =>*/}
        {/*            handleSortChange(*/}
        {/*                e.target.value as "default" | "price-asc" | "price-desc"*/}
        {/*            )*/}
        {/*        }*/}
        {/*        className="px-4 py-2 border border-gray-3 rounded-lg text-sm focus:outline-none focus:border-brand-neon"*/}
        {/*    >*/}
        {/*        <option value="price-desc">Price: High to Low</option>*/}
        {/*        <option value="price-asc">Price: Low to High</option>*/}
        {/*    </select>*/}
        {/*</div>*/}

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-7.5 gap-y-9">
          {currentProducts.length > 0 ? (
            currentProducts.map((item) => (
              <ProductItem key={item.id} item={item} />
            ))
          ) : (
            <div className="col-span-full text-center py-12 text-dark-4">
              No products found matching your filters.
            </div>
          )}
        </div>

        {/* Pagination */}
        {filteredProducts.length > 0 && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-10">
            {/* Previous Button */}
            <button
              className="px-4 py-2 border border-gray-3 rounded-lg hover:bg-gray-1 disabled:opacity-50 disabled:cursor-not-allowed transition"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              Previous
            </button>

            {/* Page Numbers */}
            {getPageNumbers().map((page, index) => {
              if (page === "...") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    className="px-3 py-2 text-dark-4"
                  >
                    ...
                  </span>
                );
              }

              return (
                <button
                  key={page}
                  className={`px-4 py-2 rounded-lg transition ${
                    currentPage === page
                      ? "bg-brand-neon text-brand-black"
                      : "border border-gray-3 hover:bg-gray-1"
                  }`}
                  onClick={() => handlePageChange(page as number)}
                >
                  {page}
                </button>
              );
            })}

            {/* Next Button */}
            <button
              className="px-4 py-2 border border-gray-3 rounded-lg hover:bg-gray-1 disabled:opacity-50 disabled:cursor-not-allowed transition"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Next
            </button>
          </div>
        )}

        {/* Page Info */}
        {filteredProducts.length > 0 && totalPages > 1 && (
          <div className="text-center mt-4">
            <p className="text-sm text-dark-4">
              Page {currentPage} of {totalPages}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
