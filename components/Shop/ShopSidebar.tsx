"use client";
import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";

import PriceRange from "@/components/Shop/PriceRange";
import { Category } from "@/types/category";
import { Product } from "@/types/product";

export const BRANDS = [
  "Oraimo",
  "Itel",
  "Tecno",
  "HP",
  "Lenovo",
  "Dell",
  "Apple",
  "Samsung",
  "Infinix",
  "Oppo",
  "Vivo",
  "Redmi",
  "Atel",
  "Saffron",
  "Vifone",
  "Luxus",
  "Q-Seven",
  "X.Oda",
  "Corn",
  "F+",
  "Calus",
  "Oking",
  "KGTel",
  "Winro",
  "Gerd",
  "Ugbad",
  "Damal",
];
export const brandOf = (p: Product) => p.title.split(" ")[0].toLowerCase();

export type FilterState = {
  selectedCategory: string | null;
  selectedBrands: string[];
  minPrice: number;
  maxPrice: number;
};

type Props = {
  categories: Category[];
  products: Product[];
  filters: FilterState;
  priceLimit: number;
  onFilterChange: (filters: FilterState) => void;
};

const LIMIT = { categories: 6, brands: 9 };

function BrandLogo({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);

  if (failed)
    return (
      <span className="truncate text-xs font-bold text-[#040d08]">{name}</span>
    );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={(el) => {
        if (el?.complete && !el.naturalWidth) setFailed(true);
      }}
      alt={name}
      className="h-6 min-w-0 max-w-full object-contain"
      src={`/images/brands/${name.toLowerCase()}.svg`}
      onError={() => setFailed(true)}
    />
  );
}

const card = "rounded-xl bg-white p-3";
const heading = "mb-3 text-sm font-semibold text-dark";

function More({
  open,
  hidden,
  onClick,
}: {
  open: boolean;
  hidden: number;
  onClick: () => void;
}) {
  return (
    <button
      aria-expanded={open}
      className="mt-3 w-full rounded-lg bg-page py-2 text-xs font-semibold text-dark"
      type="button"
      onClick={onClick}
    >
      {open ? "Show less" : `Show ${hidden} more`}
    </button>
  );
}

export default function ShopSidebar({
  categories,
  products,
  filters,
  priceLimit,
  onFilterChange,
}: Props) {
  const [allCategories, setAllCategories] = useState(false);
  const [allBrands, setAllBrands] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // The mobile sheet locks page scroll, and closes on Escape or a wider screen
  useEffect(() => {
    if (!mobileOpen) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => setMobileOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
    };
  }, [mobileOpen]);

  const activeCount =
    (filters.selectedCategory ? 1 : 0) +
    filters.selectedBrands.length +
    (filters.minPrice > 0 || filters.maxPrice < priceLimit ? 1 : 0);

  const update = (change: Partial<FilterState>) =>
    onFilterChange({ ...filters, ...change });

  const toggleBrand = (brand: string) =>
    update({
      selectedBrands: filters.selectedBrands.includes(brand)
        ? filters.selectedBrands.filter((b) => b !== brand)
        : [...filters.selectedBrands, brand],
    });

  const categoryList = categories
    .map((c) => {
      const slug = String(c.slug);

      return {
        slug,
        title: c.title,
        active: filters.selectedCategory === slug,
        count: products.filter((p) => String(p.category?.slug) === slug).length,
      };
    })
    .filter((c) => c.count || c.active);

  const brandList = BRANDS.map((name) => {
    const slug = name.toLowerCase();

    return {
      slug,
      name,
      active: filters.selectedBrands.includes(slug),
      count: products.filter((p) => brandOf(p) === slug).length,
    };
  }).filter((b) => b.count || b.active);

  // selected items stay visible when the list is collapsed
  const shownCategories = categoryList.filter(
    (c, i) => allCategories || i < LIMIT.categories || c.active,
  );
  const shownBrands = brandList.filter(
    (b, i) => allBrands || i < LIMIT.brands || b.active,
  );

  return (
    <div className="lg:sticky lg:top-28">
      <button aria-expanded={mobileOpen} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-dark ring-1 ring-line lg:hidden" type="button" onClick={() => setMobileOpen(true)}>
        <SlidersHorizontal aria-hidden size={16} />
        Filters{activeCount > 0 && ` (${activeCount})`}
      </button>
      {mobileOpen && (
        <button aria-label="Close filters" className="fixed inset-0 z-[60] bg-brand-black/60 lg:hidden" type="button" onClick={() => setMobileOpen(false)} />
      )}
      <div className={`${mobileOpen ? "flex" : "hidden"} fixed inset-x-0 bottom-0 z-[70] max-h-[85dvh] flex-col rounded-t-2xl bg-page lg:static lg:z-auto lg:flex lg:max-h-[calc(100vh-8rem)] lg:rounded-none lg:bg-transparent`}>
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-0 lg:pt-0">
          <h3 className="text-base font-bold text-dark">Filters</h3>
          <div className="flex items-center gap-3">
            <button className="text-xs font-semibold text-dark underline underline-offset-4" type="button" onClick={() => onFilterChange({ selectedCategory: null, selectedBrands: [], minPrice: 0, maxPrice: priceLimit })}>
              Clear all
            </button>
            <button aria-label="Close filters" className="text-dark lg:hidden" type="button" onClick={() => setMobileOpen(false)}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-4 lg:px-0">
        <section className={card}>
          <h4 className={heading}>Categories</h4>
          <div className="grid grid-cols-2 gap-2">
            {shownCategories.map((c) => (
              <button
                key={c.slug}
                aria-pressed={c.active}
                className={`flex min-h-16 flex-col justify-between gap-1 rounded-lg p-2.5 text-left transition ${
                  c.active
                    ? "bg-brand-neon text-brand-black"
                    : "bg-page text-dark hover:ring-1 hover:ring-brand-neon"
                }`}
                type="button"
                onClick={() =>
                  update({ selectedCategory: c.active ? null : c.slug })
                }
              >
                <span className="text-xs font-semibold leading-4">
                  {c.title}
                </span>
                <span className="text-[11px] opacity-70">
                  {c.count} {c.count === 1 ? "item" : "items"}
                </span>
              </button>
            ))}
          </div>
          {categoryList.length > LIMIT.categories && (
            <More
              hidden={categoryList.length - shownCategories.length}
              open={allCategories}
              onClick={() => setAllCategories(!allCategories)}
            />
          )}
        </section>

        <section className={card}>
          <h4 className={heading}>Brands</h4>
          <div className="grid grid-cols-3 gap-2">
            {shownBrands.map((b) => (
              <button
                key={b.slug}
                aria-label={`${b.name}, ${b.count} products`}
                aria-pressed={b.active}
                className={`flex h-12 items-center justify-center gap-1 rounded-lg bg-[#fff] px-2 ring-inset transition ${
                  b.active
                    ? "ring-2 ring-brand-neon"
                    : "ring-1 ring-line hover:ring-brand-neon"
                }`}
                title={`${b.name} (${b.count})`}
                type="button"
                onClick={() => toggleBrand(b.slug)}
              >
                <BrandLogo name={b.name} />
                {b.name === "Tecno" && (
                  <span className="text-xs font-bold text-[#040d08]">
                    Tecno
                  </span>
                )}
              </button>
            ))}
          </div>
          {brandList.length > LIMIT.brands && (
            <More
              hidden={brandList.length - shownBrands.length}
              open={allBrands}
              onClick={() => setAllBrands(!allBrands)}
            />
          )}
        </section>

        <section className={card}>
          <PriceRange
            limit={priceLimit}
            max={filters.maxPrice}
            min={filters.minPrice}
            prices={products.map((p) => p.price)}
            onChange={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
          />
        </section>
        </div>
        <div className="border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
          <button className="h-11 w-full rounded-lg bg-brand-neon text-sm font-semibold text-brand-black" type="button" onClick={() => setMobileOpen(false)}>
            View products
          </button>
        </div>
      </div>
    </div>
  );
}
