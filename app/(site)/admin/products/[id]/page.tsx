import type { Metadata } from "next";

import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ProductForm from "@/components/Admin/ProductForm";

export const metadata: Metadata = {
  title: "Edit product",
  robots: { index: false },
};

// The id "new" creates a product
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const product =
    id === "new" ? null : await prisma.product.findUnique({ where: { id } });

  if (id !== "new" && !product) notFound();
  const categories = await prisma.category.findMany({
    orderBy: { title: "asc" },
  });

  return (
    <div className="max-w-2xl">
      <Link className="text-sm font-semibold underline" href="/admin/products">
        Back to products
      </Link>
      <h1 className="mb-4 text-2xl font-bold text-dark">
        {product ? "Edit product" : "Add product"}
      </h1>
      <ProductForm
        categories={categories}
        product={
          product
            ? {
                ...product,
                images: ((product.productVariants as any[]) ?? []).map(
                  (v) => v.image,
                ),
              }
            : undefined
        }
      />
    </div>
  );
}
