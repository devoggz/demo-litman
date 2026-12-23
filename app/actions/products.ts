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
  const oldImage: string | undefined = variants[0]?.image;
  let image = text("imageUrl") || oldImage;
  const file = form.get("image") as File | null;

  if (file?.size) {
    if (file.size > 2_000_000) return { error: "Keep the image under 2 MB." };
    const data = new Uint8Array(await file.arrayBuffer());
    const type = imageType(data);

    if (!type) return { error: "Upload a JPG, PNG or WebP image." };
    image = `/api/images/${(await prisma.productImage.create({ data: { type, data } })).id}`;
  } else if (image !== oldImage && !/^(https:\/\/|\/)/.test(image ?? "")) {
    return { error: "Image link must start with https:// or /" };
  }
  if (!image) return { error: "Add a product image." };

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
    productVariants: [
      {
        color: "Default",
        size: "Standard",
        isDefault: true,
        ...variants[0],
        image,
      },
      ...variants.slice(1),
    ],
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
  if (oldImage !== image) await dropImage(oldImage);
  refresh();
  redirect("/admin");
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const product = await prisma.product.delete({ where: { id } });

  await dropImage((product.productVariants as any[])?.[0]?.image);
  refresh();
}
