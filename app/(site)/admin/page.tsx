import type { Metadata } from "next";

import Link from "next/link";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { updateStock } from "@/app/actions/products";
import AdminNav from "@/components/Admin/AdminNav";
import DeleteButton from "@/components/Admin/DeleteButton";

export const metadata: Metadata = {
  title: "Products admin",
  robots: { index: false },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdmin();
  const { q = "", page = "1" } = await searchParams;
  const current = Math.max(1, Number(page) || 1);
  const where = { title: { contains: q, mode: "insensitive" as const } };
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (current - 1) * 25,
      take: 25,
    }),
    prisma.product.count({ where }),
  ]);
  const link = (n: number) => `/admin?q=${encodeURIComponent(q)}&page=${n}`;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-35 text-dark lg:pt-28">
      <AdminNav />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products ({total})</h1>
        <Link
          className="rounded-full bg-brand-neon px-5 py-2 font-bold text-brand-black"
          href="/admin/products/new"
        >
          Add product
        </Link>
      </div>
      <form className="mb-4">
        <input
          aria-label="Search products"
          className="w-full rounded-lg border border-gray-3 bg-white px-4 py-2"
          defaultValue={q}
          name="q"
          placeholder="Search by title, then press Enter"
        />
      </form>
      <ul className="divide-y divide-gray-3 rounded-2xl border border-gray-3 bg-white">
        {products.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
            <span className="min-w-0 flex-1 font-semibold">{p.title}</span>
            <span>KES {p.price.toLocaleString("en-US")}</span>
            <form
              action={updateStock.bind(null, p.id)}
              className="flex items-center gap-2 text-sm"
            >
              <label>
                Stock{" "}
                <input
                  key={p.quantity}
                  className={`w-20 rounded-lg border px-2 py-1 ${p.quantity < 3 ? "border-red" : "border-gray-3"}`}
                  defaultValue={p.quantity}
                  min={0}
                  name="quantity"
                  type="number"
                />
              </label>
              <button className="font-semibold underline" type="submit">
                Save
              </button>
            </form>
            <Link
              className="font-semibold underline"
              href={`/admin/products/${p.id}`}
            >
              Edit
            </Link>
            <DeleteButton id={p.id} title={p.title} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between font-semibold">
        {current > 1 ? (
          <Link href={link(current - 1)}>Previous</Link>
        ) : (
          <span />
        )}
        {current * 25 < total && <Link href={link(current + 1)}>Next</Link>}
      </div>
    </div>
  );
}
