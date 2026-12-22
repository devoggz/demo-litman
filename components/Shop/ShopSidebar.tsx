"use client";
import { useState } from "react";

import { Category } from "@/types/category";
import { Product } from "@/types/product";

export const BRANDS = ["Oraimo", "Itel", "Tecno", "HP", "Lenovo", "Dell", "Apple", "Samsung", "Infinix", "Oppo", "Vivo", "Redmi", "Atel", "Saffron", "Vifone", "Luxus", "Q-Seven", "X.Oda", "Corn", "F+", "Calus", "Oking", "KGTel", "Winro", "Gerd", "Ugbad", "Damal"];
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

const ICON_ONLY = ["Apple", "Redmi", "Tecno"];

function BrandLogo({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) return ICON_ONLY.includes(name) ? null : <span className="text-base font-bold text-dark">{name}</span>;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={name}
      className="h-7 w-auto max-w-24 rounded bg-[#fff] object-contain p-0.5"
      src={`/images/brands/${name.toLowerCase()}.svg`}
      ref={(el) => {
        if (el?.complete && !el.naturalWidth) setFailed(true);
      }}
      onError={() => setFailed(true)}
    />
  );
}

const card = "rounded-xl border border-gray-3 bg-white p-4";
const heading = "mb-3 text-sm font-bold uppercase tracking-wide text-dark";

export default function ShopSidebar({
  categories,
  products,
  filters,
  priceLimit,
  onFilterChange,
}: Props) {
  const update = (change: Partial<FilterState>) =>
    onFilterChange({ ...filters, ...change });

  const toggleBrand = (brand: string) =>
    update({
      selectedBrands: filters.selectedBrands.includes(brand)
        ? filters.selectedBrands.filter((b) => b !== brand)
        : [...filters.selectedBrands, brand],
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-dark">Filters</h3>
        <button
          className="rounded-lg border border-dark px-3 py-1.5 text-sm font-semibold text-dark hover:bg-dark hover:text-white"
          type="button"
          onClick={() =>
            onFilterChange({ selectedCategory: null, selectedBrands: [], maxPrice: priceLimit })
          }
        >
          Clear all
        </button>
      </div>

      <section className={card}>
        <h4 className={heading}>Brand</h4>
        <div className="space-y-2">
          {BRANDS.map((name) => {
            const slug = name.toLowerCase();
            const active = filters.selectedBrands.includes(slug);
            const count = products.filter((p) => brandOf(p) === slug).length;

            if (!count) return null;

            return (
              <button
                key={slug}
                aria-pressed={active}
                className={`flex w-full items-center justify-between rounded-lg border-2 bg-white px-3 py-3 transition ${
                  active ? "border-dark shadow-md" : "border-gray-3 hover:border-dark-3"
                }`}
                type="button"
                onClick={() => toggleBrand(slug)}
              >
                <span className="flex items-center gap-2">
                  <BrandLogo name={name} />
                  {ICON_ONLY.includes(name) && <span className="text-sm font-bold text-dark">{name}</span>}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    active ? "bg-brand-neon text-brand-black" : "bg-gray-3 text-dark"
                  }`}
                >
                  {active ? "✓ " : ""}
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={card}>
        <h4 className={heading}>Category</h4>
        <ul className="space-y-1">
          {categories.map((category) => {
            const slug = String(category.slug);
            const active = filters.selectedCategory === slug;
            const count = products.filter((p) => String(p.category?.slug) === slug).length;

            if (!count && !active) return null;

            return (
              <li key={category.id}>
                <button
                  aria-pressed={active}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                    active ? "bg-brand-neon text-brand-black" : "text-dark hover:bg-gray-3"
                  }`}
                  type="button"
                  onClick={() => update({ selectedCategory: active ? null : slug })}
                >
                  <span>{category.title}</span>
                  <span className={active ? "text-brand-black" : "text-dark-3"}>{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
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
  );
}
