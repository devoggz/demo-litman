/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";

import Link from "next/link";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { updateStock } from "@/app/actions/products";
import DeleteButton from "@/components/Admin/DeleteButton";

export const metadata: Metadata = {
  title: "Products admin",
  robots: { index: false },
};

const FILTERS = {
  all: { label: "All products", where: {} },
  low: { label: "Low stock", where: { quantity: { gt: 0, lt: 3 } } },
  out: { label: "Out of stock", where: { quantity: { lte: 0 } } },
  photo: {
    label: "Needs photo",
    where: {
      AND: [
        {
          OR: ["/products-cards/", "placehold"].map((text) => ({
            productVariants: { path: ["0", "image"], string_contains: text },
          })),
        },
      ],
    },
  },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; stock?: string }>;
}) {
  await requireAdmin();
  const { q = "", page = "1", stock = "all" } = await searchParams;
  const filter = stock === "low" || stock === "out" || stock === "photo" ? stock : "all";
  const current = Math.max(1, Number(page) || 1);
  const search = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { sku: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};
  const where = { ...search, ...FILTERS[filter].where };
  const keys = ["all", "low", "out", "photo"] as const;
  const [products, total, ...counts] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: { updatedAt: "desc" },
      skip: (current - 1) * 25,
      take: 25,
    }),
    prisma.product.count({ where }),
    ...keys.map((k) => prisma.product.count({ where: FILTERS[k].where })),
  ]);
  const link = (s: string, n = 1) =>
    `/admin/products?stock=${s}&q=${encodeURIComponent(q)}&page=${n}`;
  const pageLink = "rounded-full border border-gray-3 bg-white px-5 py-2";

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Products</h1>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {keys.map((k, i) => (
          <Link
            key={k}
            aria-current={filter === k ? "true" : undefined}
            className={`rounded-2xl border bg-white p-4 ${filter === k ? "border-brand-black ring-2 ring-brand-neon" : "border-gray-3"}`}
            href={link(k)}
          >
            <span className="block text-2xl font-bold">{counts[i]}</span>
            <span className="text-sm text-dark-3">{FILTERS[k].label}</span>
          </Link>
        ))}
      </div>
      <form className="mb-4 flex gap-2">
        <input name="stock" type="hidden" value={filter} />
        <input
          key={q}
          aria-label="Search products"
          className="min-w-0 flex-1 rounded-full border border-gray-3 bg-white px-5 py-2"
          defaultValue={q}
          name="q"
          placeholder="Search by title or SKU"
          type="search"
        />
        <button
          className="rounded-full bg-brand-black px-5 font-bold text-brand-neon"
          type="submit"
        >
          Search
        </button>
      </form>
      {!products.length && (
        <p className="rounded-2xl border border-gray-3 bg-white p-8 text-center">
          No products match.{" "}
          <Link className="underline" href="/admin/products">
            Show all
          </Link>
        </p>
      )}
      <ul className="space-y-3">
        {products.map((p) => {
          const image = (p.productVariants as { image?: string }[])?.[0]?.image;

          return (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-gray-3 bg-white p-3"
            >
              {image ? (
                <img
                  alt=""
                  className="h-16 w-16 rounded-xl bg-gray-1 object-contain"
                  src={image}
                />
              ) : (
                <span className="grid h-16 w-16 place-items-center rounded-xl bg-gray-2 text-xs">
                  No photo
                </span>
              )}
              <div className="min-w-0 flex-1 basis-48">
                <Link
                  className="font-semibold hover:underline"
                  href={`/admin/products/${p.id}`}
                >
                  {p.title}
                </Link>
                <p className="text-sm text-dark-3">
                  {p.category?.title ?? "No category"}
                  {p.sku && ` · ${p.sku}`}
                </p>
                <p className="font-bold">
                  KES {(p.discountedPrice ?? p.price).toLocaleString("en-US")}
                  {p.discountedPrice != null && (
                    <s className="ml-2 text-sm font-normal text-dark-3">
                      {p.price.toLocaleString("en-US")}
                    </s>
                  )}
                </p>
              </div>
              <form
                action={updateStock.bind(null, p.id)}
                className="flex items-center gap-2"
              >
                <input
                  key={p.quantity}
                  aria-label={`Stock for ${p.title}`}
                  className={`w-20 rounded-lg border px-2 py-2 ${p.quantity < 3 ? "border-red bg-red-light-6" : "border-gray-3"}`}
                  defaultValue={p.quantity}
                  min={0}
                  name="quantity"
                  type="number"
                />
                <button
                  className="rounded-lg bg-gray-2 px-3 py-2 text-sm font-semibold"
                  type="submit"
                >
                  Save stock
                </button>
              </form>
              <div className="flex items-center gap-3">
                <Link
                  className="rounded-lg bg-brand-black px-4 py-2 text-sm font-semibold text-brand-neon"
                  href={`/admin/products/${p.id}`}
                >
                  Edit
                </Link>
                <DeleteButton id={p.id} title={p.title} />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex items-center justify-between font-semibold">
        {current > 1 ? (
          <Link className={pageLink} href={link(filter, current - 1)}>
            Previous
          </Link>
        ) : (
          <span />
        )}
        <span className="text-sm">
          Page {current} of {Math.max(1, Math.ceil(total / 25))}
        </span>
        {current * 25 < total ? (
          <Link className={pageLink} href={link(filter, current + 1)}>
            Next
          </Link>
        ) : (
          <span />
        )}
      </div>
    </>
  );
}
