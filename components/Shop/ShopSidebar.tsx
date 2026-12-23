"use client";
import { useState } from "react";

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

const card = "rounded-xl bg-white p-4";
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-dark">Filters</h3>
        <div className="flex items-center gap-3">
          <button
            className="text-sm font-semibold text-dark underline underline-offset-4"
            type="button"
            onClick={() =>
              onFilterChange({
                selectedCategory: null,
                selectedBrands: [],
                maxPrice: priceLimit,
              })
            }
          >
            Clear all
          </button>
          <button
            aria-expanded={mobileOpen}
            className="rounded-lg bg-brand-neon px-3 py-1.5 text-sm font-semibold text-brand-black lg:hidden"
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <div className={`space-y-4 lg:block ${mobileOpen ? "block" : "hidden"}`}>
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
          <h4 className={heading}>Max price</h4>
          <p className="mb-3 text-base font-bold text-dark">
            KES {filters.maxPrice.toLocaleString("en-US")}
          </p>
          <input
            aria-label="Maximum price"
            className="w-full cursor-pointer accent-brand-neon"
            max={priceLimit}
            min={0}
            step={50}
            type="range"
            value={filters.maxPrice}
            onChange={(e) => update({ maxPrice: Number(e.target.value) })}
          />
        </section>
      </div>
    </div>
  );
}
