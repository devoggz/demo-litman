"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Trust the file's first bytes, not the type the browser claims
function imageType(bytes: Uint8Array) {
  const b = Buffer.from(bytes);

  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b.subarray(1, 4).toString() === "PNG") return "image/png";
  if (b.subarray(8, 12).toString() === "WEBP") return "image/webp";

  return null;
}

function refresh() {
  revalidateTag("products");
  revalidateTag("categories");
  revalidatePath("/", "layout");
}

const dropImage = async (url?: string) => {
  const id = url?.match(/^\/api\/images\/(\w+)$/)?.[1];

  if (id) await prisma.productImage.deleteMany({ where: { id } });
};

export async function saveProduct(
  id: string | null,
  _: { error: string },
  form: FormData,
) {
  await requireAdmin();
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const title = text("title");
  const price = Number(text("price"));
  const quantity = Number(text("quantity") || 0);
  const sale = text("discountedPrice") ? Number(text("discountedPrice")) : null;
  const sku = text("sku") || null;

  if (!title || !Number.isInteger(price) || price <= 0)
    return { error: "Enter a title and a whole price above 0." };
  if (!Number.isInteger(quantity) || quantity < 0)
    return { error: "Stock must be 0 or more." };
  if (sale !== null && (!Number.isInteger(sale) || sale <= 0 || sale >= price))
    return { error: "Sale price must be below the price." };
  if (
    sku &&
    (await prisma.product.findFirst({ where: { sku, NOT: { id: id ?? "" } } }))
  )
    return { error: "That SKU is already used." };

  const old = id ? await prisma.product.findUnique({ where: { id } }) : null;
  const variants = (old?.productVariants as any[]) ?? [];
  const removed = new Set(form.getAll("remove").map(String));
  const kept = variants.filter((v) => !removed.has(v.image));
  const files = (form.getAll("images") as File[]).filter((f) => f.size);
  const link = text("imageUrl");

  if (link && !/^(https:\/\/|\/)/.test(link))
    return { error: "Image link must start with https:// or /" };
  if (files.length + kept.length + (link ? 1 : 0) > 8)
    return { error: "Use at most 8 images." };
  if (!files.length && !link && !kept.length)
    return { error: "Add a product image." };

  // Check every file before saving any of them
  const uploads: { type: string; data: Uint8Array }[] = [];

  for (const file of files) {
    if (file.size > 2_000_000) return { error: "Keep each image under 2 MB." };
    const data = new Uint8Array(await file.arrayBuffer());
    const type = imageType(data);

    if (!type) return { error: "Upload JPG, PNG or WebP images." };
    uploads.push({ type, data });
  }
  const added = link ? [link] : [];

  for (const data of uploads)
    added.push(
      `/api/images/${(await prisma.productImage.create({ data })).id}`,
    );

  const template = variants[0] ?? { color: "Default", size: "Standard" };
  const images = [
    ...kept,
    ...added.map((image) => ({ ...template, image })),
  ].map((variant, i) => ({ ...variant, isDefault: i === 0 }));

  const description = text("description") || title;
  const categoryId = Number(text("categoryId")) || null;
  const data = {
    title,
    price,
    quantity,
    sku,
    categoryId,
    discountedPrice: sale,
    shortDescription: description,
    description,
    productVariants: images,
  };

  if (id) {
    await prisma.product.update({
      where: { id },
      data: {
        ...data,
        ...(old?.description === description ? {} : { body: null }),
      },
    });
  } else {
    let slug = slugify(title) || "product";

    if (await prisma.product.findUnique({ where: { slug } }))
      slug += `-${Date.now().toString(36)}`;
    await prisma.product.create({
      data: { ...data, slug, tags: [title.split(" ")[0]] },
    });
  }
  for (const variant of variants)
    if (removed.has(variant.image)) await dropImage(variant.image);
  refresh();
  redirect("/admin/products");
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const product = await prisma.product.delete({ where: { id } });

  for (const variant of (product.productVariants as any[]) ?? [])
    await dropImage(variant.image);
  refresh();
}

export async function updateStock(id: string, form: FormData) {
  await requireAdmin();
  const quantity = Number(form.get("quantity"));

  if (!Number.isInteger(quantity) || quantity < 0) return;
  await prisma.product.update({ where: { id }, data: { quantity } });
  refresh();
}
