#!/usr/bin/env bash
# Run from the demo-litman folder AFTER fix-production.sh: bash shop-upgrade.sh
# Safe to run more than once. Your previous files are saved in a .backup folder.
set -euo pipefail
[ -f scripts/prebuild.mjs ] && [ -f app/actions/products.ts ] && [ -f .env ] ||
  { echo "Run this from the demo-litman folder, after fix-production.sh."; exit 1; }

B=".backup-$(date +%Y%m%d-%H%M%S)-upgrade"; mkdir -p "$B"
tar cf "$B/before.tar" app components config utils prisma next.config.js
[ -d public ] && tar cf "$B/public.tar" public

echo "==> 1/5 Writing new and updated files"
mkdir -p 'config'
cat > 'config/url.ts' <<'__LITMAN__'
// Set NEXT_PUBLIC_SITE_URL to override. Vercel supplies your production domain.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (host ? `https://${host}` : "http://localhost:3000");
__LITMAN__
mkdir -p 'app'
cat > 'app/robots.ts' <<'__LITMAN__'
import type { MetadataRoute } from "next";

import { siteUrl } from "@/config/url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/images/"],
      disallow: ["/admin", "/account", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
__LITMAN__
mkdir -p 'app'
cat > 'app/sitemap.ts' <<'__LITMAN__'
import type { MetadataRoute } from "next";

import { prisma } from "@/app/lib/prisma";
import { siteUrl } from "@/config/url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ select: { slug: true } }),
  ]);

  return [
    { url: siteUrl },
    { url: `${siteUrl}/shop-with-sidebar` },
    { url: `${siteUrl}/about` },
    ...categories.map((c) => ({ url: `${siteUrl}/category/${c.slug}` })),
    ...products.map((p) => ({
      url: `${siteUrl}/products/${p.slug}`,
      lastModified: p.updatedAt,
    })),
  ];
}
__LITMAN__
mkdir -p 'app'
cat > 'app/opengraph-image.tsx' <<'__LITMAN__'
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Litman Technologies, Kakamega";

// The picture shown when a link is shared on WhatsApp or social media
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#040d08",
        color: "white",
      }}
    >
      <div style={{ fontSize: 80, color: "#0df205" }}>Litman Technologies</div>
      <div style={{ fontSize: 44, marginTop: 24 }}>
        Phones, laptops and accessories in Kakamega
      </div>
      <div style={{ fontSize: 36, marginTop: 40 }}>Order on WhatsApp</div>
    </div>,
    size,
  );
}
__LITMAN__
mkdir -p 'app'
cat > 'app/icon.svg' <<'__LITMAN__'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#040d08"/><path d="M37 6 14 36h15l-4 22 25-32H34z" fill="#0df205"/></svg>
__LITMAN__
mkdir -p 'app/about'
cat > 'app/about/page.tsx' <<'__LITMAN__'
import type { Metadata } from "next";

import Link from "next/link";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Litman Technologies sells phones, laptops and accessories in Kakamega, Kenya.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="space-y-4 text-dark">
      <h1 className="text-3xl font-bold">About Litman Technologies</h1>
      <p>
        We sell phones, laptops and accessories in Kakamega, with free delivery
        around town.
      </p>
      <p>
        Call us on{" "}
        <a className="underline" href="tel:+254701699766">
          +254 701 699 766
        </a>
        .
      </p>
      <Link
        className="inline-block rounded-full bg-brand-neon px-6 py-3 font-bold text-brand-black"
        href="/shop-with-sidebar"
      >
        Shop now
      </Link>
    </div>
  );
}
__LITMAN__
mkdir -p 'app/api/orders'
cat > 'app/api/orders/route.ts' <<'__LITMAN__'
import { NextRequest, NextResponse } from "next/server";

import { currentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

// Limits spam orders (per server instance)
const hits = new Map<string, { count: number; until: number }>();

function tooMany(ip: string) {
  const hit = hits.get(ip);

  if (!hit || hit.until < Date.now()) {
    hits.set(ip, { count: 1, until: Date.now() + 10 * 60_000 });

    return false;
  }

  return ++hit.count > 20;
}

type Line = { id?: unknown; quantity?: unknown; options?: unknown };

export async function POST(request: NextRequest) {
  const fail = (status: number) => NextResponse.json({ ok: false }, { status });
  const origin = request.headers.get("origin");

  if (origin && new URL(origin).host !== request.headers.get("host"))
    return fail(403);
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local"))
    return fail(429);

  const body = await request.json().catch(() => null);
  const reference = String(body?.reference ?? "");
  const lines: Line[] = Array.isArray(body?.items)
    ? body.items.slice(0, 30)
    : [];

  if (!/^LT-[A-Z0-9]{8}$/.test(reference) || !lines.length) return fail(400);

  // Names and prices always come from the database, never from the browser
  const products = await prisma.product.findMany({
    where: { id: { in: lines.map((line) => String(line.id)) } },
  });
  const items = lines.flatMap((line) => {
    const product = products.find((p) => p.id === String(line.id));
    const quantity = Math.min(
      99,
      Math.max(1, Math.floor(Number(line.quantity)) || 1),
    );

    if (!product) return [];

    return [
      {
        id: product.id,
        title: product.title,
        slug: product.slug,
        price: product.discountedPrice ?? product.price,
        quantity,
        options: String(line.options ?? "").slice(0, 80),
      },
    ];
  });

  if (!items.length) return fail(400);

  await prisma.order.createMany({
    skipDuplicates: true,
    data: [
      {
        reference,
        items,
        total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
        userId: (await currentUser())?.id ?? null,
      },
    ],
  });

  return NextResponse.json({ ok: true });
}
__LITMAN__
mkdir -p 'app/api/me'
cat > 'app/api/me/route.ts' <<'__LITMAN__'
import { NextResponse } from "next/server";

import { currentUser } from "@/app/lib/auth";

export async function GET() {
  const user = await currentUser();

  return NextResponse.json(
    { user: user ? { name: user.name, role: user.role } : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
__LITMAN__
mkdir -p 'app/actions'
cat > 'app/actions/orders.ts' <<'__LITMAN__'
"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

const STATUSES = ["NEW", "CONFIRMED", "DELIVERED", "CANCELLED"] as const;

type Item = { id: string; quantity: number };

// Confirmed and delivered orders take stock; moving back returns it
export async function setOrderStatus(id: string, form: FormData) {
  await requireAdmin();
  const status = STATUSES.find((s) => s === form.get("status"));

  if (!status) return;
  const take = status === "CONFIRMED" || status === "DELIVERED";

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.update({ where: { id }, data: { status } });
    // Flip the flag first, so a double click cannot adjust stock twice
    const changed = await tx.order.updateMany({
      where: { id, stockDeducted: !take },
      data: { stockDeducted: take },
    });

    if (!changed.count) return;
    for (const item of order.items as Item[]) {
      const product = await tx.product.findUnique({ where: { id: item.id } });

      if (!product) continue;
      await tx.product.update({
        where: { id: item.id },
        data: {
          quantity: take
            ? Math.max(0, product.quantity - item.quantity)
            : product.quantity + item.quantity,
        },
      });
    }
  });
  revalidateTag("products");
  revalidatePath("/", "layout");
}

export async function deleteOrder(id: string) {
  await requireAdmin();
  await prisma.order.delete({ where: { id } });
  revalidatePath("/admin/orders");
}
__LITMAN__
mkdir -p 'app/actions'
cat > 'app/actions/products.ts' <<'__LITMAN__'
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
  redirect("/admin");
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
__LITMAN__
mkdir -p 'components/Header'
cat > 'components/Header/AccountButton.tsx' <<'__LITMAN__'
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { UserIcon } from "./icons";

export default function AccountButton({ className }: { className: string }) {
  const pathname = usePathname();
  const [user, setUser] = useState<{ name: string | null } | null>(null);

  // Re-check after each page change, so signing in or out shows at once
  useEffect(() => {
    fetch("/api/me")
      .then((response) => response.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, [pathname]);

  const label = user ? "My account" : "Sign in";

  return (
    <Link
      aria-label={label}
      className={`${className} sm:!w-auto sm:gap-1.5 sm:px-3`}
      href={user ? "/account" : "/signin"}
      title={label}
    >
      <UserIcon />
      <span className="hidden text-sm font-semibold sm:inline">
        {user ? "Account" : "Sign in"}
      </span>
    </Link>
  );
}
__LITMAN__
mkdir -p 'components/Admin'
cat > 'components/Admin/AdminNav.tsx' <<'__LITMAN__'
import Link from "next/link";

export default function AdminNav() {
  return (
    <nav aria-label="Admin" className="mb-6 flex gap-4 font-semibold">
      <Link className="underline" href="/admin">
        Products
      </Link>
      <Link className="underline" href="/admin/orders">
        Orders
      </Link>
    </nav>
  );
}
__LITMAN__
mkdir -p 'components/Admin'
cat > 'components/Admin/ConfirmButton.tsx' <<'__LITMAN__'
"use client";

export default function ConfirmButton({ question }: { question: string }) {
  return (
    <button
      className="font-semibold text-red"
      type="submit"
      onClick={(event) => {
        if (!window.confirm(question)) event.preventDefault();
      }}
    >
      Delete
    </button>
  );
}
__LITMAN__
mkdir -p 'components/Admin'
cat > 'components/Admin/ProductForm.tsx' <<'__LITMAN__'
"use client";
/* eslint-disable @next/next/no-img-element */

import { ChangeEvent, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";

import { saveProduct } from "@/app/actions/products";
import { button, input } from "@/components/Auth/AuthForm";

type Props = {
  categories: { id: number; title: string }[];
  product?: {
    id: string;
    title: string;
    price: number;
    discountedPrice: number | null;
    quantity: number;
    sku: string | null;
    description: string | null;
    categoryId: number | null;
    images: string[];
  };
};

// Resizes photos in the browser so uploads stay small and pages load fast
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.82),
  );

  if (!blob || blob.size >= file.size) return file;
  // Some browsers cannot write WebP and return PNG instead
  const extension = blob.type.split("/")[1];

  return new File([blob], file.name.replace(/\.\w+$/, `.${extension}`), {
    type: blob.type,
  });
}

function Save({ busy }: { busy: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button className={button} disabled={pending || busy} type="submit">
      {busy ? "Preparing images..." : pending ? "Saving..." : "Save product"}
    </button>
  );
}

export default function ProductForm({ categories, product }: Props) {
  const [state, action] = useFormState(
    saveProduct.bind(null, product?.id ?? null),
    { error: "" },
  );
  const [busy, setBusy] = useState(false);

  const prepare = async (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.currentTarget;

    setBusy(true);
    try {
      const list = new DataTransfer();

      for (const file of Array.from(field.files ?? []))
        list.items.add(await shrink(file));
      field.files = list.files;
    } catch {
      // Keep the originals; the server still checks them
    }
    setBusy(false);
  };

  const field = (
    label: string,
    name: string,
    value: string | number | null | undefined,
    type = "text",
    required = false,
  ) => (
    <label className="block text-sm font-semibold text-dark">
      {label}
      <input
        className={input}
        defaultValue={value ?? ""}
        min={type === "number" ? 0 : undefined}
        name={name}
        required={required}
        type={type}
      />
    </label>
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-gray-3 bg-white p-6"
    >
      {field(
        "Title (start with the brand)",
        "title",
        product?.title,
        "text",
        true,
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {field("Price (KES)", "price", product?.price, "number", true)}
        {field(
          "Sale price",
          "discountedPrice",
          product?.discountedPrice,
          "number",
        )}
        {field("Stock", "quantity", product?.quantity ?? 1, "number")}
      </div>
      {field("SKU", "sku", product?.sku)}
      <label className="block text-sm font-semibold text-dark">
        Category
        <select
          className={input}
          defaultValue={product?.categoryId ?? ""}
          name="categoryId"
        >
          <option value="">None</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold text-dark">
        Description
        <textarea
          className={input}
          defaultValue={product?.description ?? ""}
          name="description"
          rows={4}
        />
      </label>
      {!!product?.images.length && (
        <div className="flex flex-wrap gap-3">
          {product.images.map((src) => (
            <label key={src} className="text-center text-sm text-dark">
              <img
                alt={product.title}
                className="h-28 w-28 rounded-lg border border-gray-3 object-contain"
                src={src}
              />
              <input name="remove" type="checkbox" value={src} /> Remove
            </label>
          ))}
        </div>
      )}
      <label className="block text-sm font-semibold text-dark">
        Add images (you can choose several, up to 8 in total)
        <input
          multiple
          accept="image/jpeg,image/png,image/webp"
          className={input}
          name="images"
          type="file"
          onChange={prepare}
        />
      </label>
      {field("Or image link", "imageUrl", "")}
      {state.error && (
        <p className="text-sm font-semibold text-red" role="alert">
          {state.error}
        </p>
      )}
      <Save busy={busy} />
    </form>
  );
}
__LITMAN__
mkdir -p 'components/Shop'
cat > 'components/Shop/CheckoutClient.tsx' <<'__LITMAN__'
"use client";

import Image from "next/image";
import Link from "next/link";

import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/utils/formatePrice";
import { sendWhatsAppOrder } from "@/utils/whatsappOrder";

export default function CheckoutClient() {
  const { cartDetails, totalPrice, removeItem, incrementItem, decrementItem } =
    useCart();
  const items = Object.values(cartDetails ?? {});

  if (!items.length) {
    return (
      <div className="px-4 pb-20 pt-35 text-center lg:pt-28">
        <h1 className="mb-4 text-2xl font-bold text-dark">
          Your cart is empty
        </h1>
        <Link
          className="inline-block rounded-full bg-brand-neon px-6 py-3 font-bold text-brand-black"
          href="/shop-with-sidebar"
        >
          Browse products
        </Link>
      </div>
    );
  }

  const order = () =>
    sendWhatsAppOrder(
      items.map((item) => ({
        id: item.id,
        title: item.name,
        slug: item.slug,
        price: item.price,
        quantity: item.quantity,
        options: [item.color, item.size].filter(Boolean).join(", "),
      })),
    );

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-35 text-dark lg:pt-28">
      <h1 className="mb-1 text-3xl font-bold">Checkout</h1>
      <p className="mb-6">
        Send your order on WhatsApp. We confirm stock, delivery and payment
        there.
      </p>
      <ul className="divide-y divide-gray-3 rounded-2xl border border-gray-3 bg-white">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 p-4">
            {item.image && (
              <Image alt={item.name} height={64} src={item.image} width={64} />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.name}</p>
              <p className="text-sm">{formatPrice(item.price)}</p>
              <div className="mt-1 flex items-center gap-3">
                <button
                  aria-label="Reduce quantity"
                  className="h-8 w-8 rounded border border-gray-3"
                  type="button"
                  onClick={() => decrementItem(item.id)}
                >
                  −
                </button>
                <span>{item.quantity}</span>
                <button
                  aria-label="Increase quantity"
                  className="h-8 w-8 rounded border border-gray-3"
                  type="button"
                  onClick={() => incrementItem(item.id)}
                >
                  +
                </button>
                <button
                  className="text-sm font-semibold text-red"
                  type="button"
                  onClick={() => removeItem(item.id)}
                >
                  Remove
                </button>
              </div>
            </div>
            <p className="font-semibold">
              {formatPrice(item.price * item.quantity)}
            </p>
          </li>
        ))}
      </ul>
      <p className="my-6 flex justify-between text-xl font-bold">
        <span>Total</span>
        <span>{formatPrice(totalPrice)}</span>
      </p>
      <button
        className="w-full rounded-full bg-brand-neon py-4 font-bold text-brand-black"
        type="button"
        onClick={order}
      >
        Order on WhatsApp
      </button>
    </div>
  );
}
__LITMAN__
mkdir -p 'utils'
cat > 'utils/whatsappOrder.ts' <<'__LITMAN__'
import { formatPrice } from "./formatePrice";

export const WHATSAPP_NUMBER = "254747896429";

export type OrderLine = {
  id: string | number;
  title: string;
  slug?: string;
  price: number;
  quantity: number;
  options?: string;
};

// Records the order for the admin page, then opens the WhatsApp chat
export const sendWhatsAppOrder = (lines: OrderLine[]) => {
  const reference = `LT-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("")}`;
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const list = lines
    .map((l) =>
      [
        `• *${l.title}*${l.options ? ` (${l.options})` : ""}`,
        `  ${l.quantity} x ${formatPrice(l.price)}`,
        l.slug ? `  ${window.location.origin}/products/${l.slug}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n");
  const message = `Hello! I would like to order:\n\n${list}\n\n*Total: ${formatPrice(total)}*\nOrder ref: ${reference}`;

  // keepalive lets the request finish even if the page is left
  fetch("/api/orders", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference, items: lines }),
  }).catch(() => {});

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  // If the browser blocks the new tab, use this one
  if (!window.open(url, "_blank")) window.location.href = url;
};
__LITMAN__
mkdir -p 'app/(site)/admin'
cat > 'app/(site)/admin/page.tsx' <<'__LITMAN__'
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
__LITMAN__
mkdir -p 'app/(site)/admin/orders'
cat > 'app/(site)/admin/orders/page.tsx' <<'__LITMAN__'
import type { Metadata } from "next";

import Link from "next/link";

import { deleteOrder, setOrderStatus } from "@/app/actions/orders";
import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import AdminNav from "@/components/Admin/AdminNav";
import ConfirmButton from "@/components/Admin/ConfirmButton";
import { formatPrice } from "@/utils/formatePrice";

type Item = {
  id: string;
  title: string;
  slug: string;
  price: number;
  quantity: number;
  options?: string;
};

export const metadata: Metadata = {
  title: "Orders admin",
  robots: { index: false },
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 25,
      take: 25,
    }),
    prisma.order.count(),
  ]);
  const users = await prisma.user.findMany({
    where: { id: { in: orders.flatMap((o) => o.userId ?? []) } },
    select: { id: true, name: true, email: true, phone: true },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-35 text-dark lg:pt-28">
      <AdminNav />
      <h1 className="text-2xl font-bold">Orders ({total})</h1>
      <p className="mb-4 text-sm">
        An order appears when a shopper taps Order on WhatsApp. Check the chat
        for its reference before you confirm it. Confirming reduces stock.
      </p>
      {!orders.length && <p>No orders yet.</p>}
      <ul className="space-y-4">
        {orders.map((order) => {
          const user = users.find((u) => u.id === order.userId);

          return (
            <li
              key={order.id}
              className="rounded-2xl border border-gray-3 bg-white p-4"
            >
              <div className="flex flex-wrap justify-between gap-2 font-bold">
                <span>{order.reference}</span>
                <span>
                  {order.createdAt.toLocaleString("en-KE", {
                    timeZone: "Africa/Nairobi",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <p className="text-sm">
                {user
                  ? [user.name, user.phone, user.email]
                      .filter(Boolean)
                      .join(" · ")
                  : "Guest (details are in the WhatsApp chat)"}
              </p>
              <ul className="my-3">
                {(order.items as Item[]).map((item, i) => (
                  <li key={i}>
                    {item.quantity} ×{" "}
                    <Link className="underline" href={`/products/${item.slug}`}>
                      {item.title}
                    </Link>{" "}
                    {item.options && `(${item.options})`} —{" "}
                    {formatPrice(item.price * item.quantity)}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <strong>Total {formatPrice(order.total)}</strong>
                <form
                  action={setOrderStatus.bind(null, order.id)}
                  className="flex gap-2"
                >
                  <select
                    key={order.status}
                    aria-label="Order status"
                    className="rounded-lg border border-gray-3 py-1"
                    defaultValue={order.status}
                    name="status"
                  >
                    <option value="NEW">New</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  <button
                    className="rounded-full bg-brand-black px-4 py-1 font-bold text-brand-neon"
                    type="submit"
                  >
                    Update
                  </button>
                </form>
                <form action={deleteOrder.bind(null, order.id)}>
                  <ConfirmButton
                    question={`Delete order ${order.reference}?`}
                  />
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex justify-between font-semibold">
        {page > 1 ? (
          <Link href={`/admin/orders?page=${page - 1}`}>Newer</Link>
        ) : (
          <span />
        )}
        {page * 25 < total && (
          <Link href={`/admin/orders?page=${page + 1}`}>Older</Link>
        )}
      </div>
    </div>
  );
}
__LITMAN__
mkdir -p 'app/(site)/admin/products/[id]'
cat > 'app/(site)/admin/products/[id]/page.tsx' <<'__LITMAN__'
import type { Metadata } from "next";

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
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-35 lg:pt-28">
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
__LITMAN__
mkdir -p 'prisma/migrations/20261223090000_orders'
cat > 'prisma/migrations/20261223090000_orders/migration.sql' <<'__LITMAN__'
-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('NEW', 'CONFIRMED', 'DELIVERED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'NEW',
    "items" JSONB NOT NULL,
    "total" INTEGER NOT NULL,
    "userId" TEXT,
    "stockDeducted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Order_reference_key" ON "Order"("reference");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");
__LITMAN__

echo "==> 2/5 Volt icon favicon"
base64 --decode > 'app/favicon.ico' <<'__LITMAN__'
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
2wAAAABJRU5ErkJggg==
__LITMAN__
base64 --decode > 'app/apple-icon.png' <<'__LITMAN__'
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
JhPQMhkA/wcwvkeY3V0vgAAAAABJRU5ErkJggg==
__LITMAN__
# Older icons would override the new one
rm -f public/favicon.ico app/icon.png app/icon.ico

echo "==> 3/5 Updating header, product page, footer and SEO"
grep -q "model Order " prisma/schema.prisma || cat >> prisma/schema.prisma <<'__LITMAN__'

enum OrderStatus {
  NEW
  CONFIRMED
  DELIVERED
  CANCELLED
}

// Recorded when a shopper taps "Order on WhatsApp"
model Order {
  id            String      @id @default(cuid())
  reference     String      @unique
  status        OrderStatus @default(NEW)
  items         Json
  total         Int
  userId        String?
  stockDeducted Boolean     @default(false)
  createdAt     DateTime    @default(now())

  @@index([createdAt])
}
__LITMAN__
node - <<'__LITMAN__'
const fs = require("fs");
const s = fs.readFileSync("next.config.js", "utf8");
fs.writeFileSync("next.config.js", s.replace('bodySizeLimit: "3mb"', 'bodySizeLimit: "4mb"'));
__LITMAN__
node - <<'__LITMAN__'
// Targeted edits to existing files. Each one reports if it could not be applied.
const fs = require("fs");

function edit(file, done, pairs) {
  let s = fs.readFileSync(file, "utf8");
  if (done && s.includes(done)) return;
  for (const [find, replace] of pairs) {
    const next = s.replace(find, replace);
    if (next === s) console.warn(`  ! Skipped one change in ${file}: ${find}`);
    s = next;
  }
  fs.writeFileSync(file, s);
}

// Header: a sign-in button that becomes "Account" once signed in
edit("components/Header/MainHeader.tsx", "<AccountButton", [
  [/<Link\s+aria-label="Account"[\s\S]*?<\/Link>/, "<AccountButton className={iconButton} />"],
  [/\s+UserIcon,(?=[\s\S]*?from "\.\/icons")/, ""],
  [/(import \{ brandLinks[^\n]*\n)/, '$1import AccountButton from "./AccountButton";\n'],
]);

// Product page: record WhatsApp orders, and no star rating without reviews
edit("components/Shop/ProductPageClient.tsx", "sendWhatsAppOrder", [
  [/import \{ openWhatsAppOrder \}/, "import { sendWhatsAppOrder }"],
  [/openWhatsAppOrder\([\s\S]*?product\.sku,\s*\);/, `sendWhatsAppOrder([
      {
        id: product.id,
        title: product.title,
        slug: product.slug,
        price: product.discountedPrice || product.price,
        quantity,
        options: [selectedVariant?.color, selectedVariant?.size]
          .filter(Boolean)
          .join(", "),
      },
    ]);`],
  [/(<div className="flex items-center gap-1">)(\s*\{\[\.\.\.Array\(5\)\]\.map\(\(_, i\) => \(\s*<span key=\{i\} className="text-yellow-400">)/,
    '<div\n                className={`items-center gap-1 ${product.reviews ? "flex" : "hidden"}`}\n              >$2'],
]);

// There is no /cart page, so these links showed "not found"
for (const file of ["components/Common/CartSidebarModal/index.tsx", "components/Footer/AccountLinks.tsx"])
  edit(file, null, fs.readFileSync(file, "utf8").includes('"/cart"') ? [[/"\/cart"/g, '"/checkout"']] : []);

// Footer: replace the template's placeholder contacts
const footer = "components/Footer/FooterAbout.tsx";
if (fs.readFileSync(footer, "utf8").includes("Las Vegas"))
  edit(footer, null, [
    [/"685 Market Street[^"]*"/, '"Kakamega, Kenya"'],
    [/"\(\+099\)[^"]*"/, '"+254 701 699 766"'],
    [/"support@example\.com"/, '"shop@litman.co.ke"'],
  ]);

// SEO: names, titles and descriptions
edit("config/site.ts", 'name: "Litman Technologies"', [
  [/name: "Quality ni Sisi",/, 'name: "Litman Technologies",'],
  [/description: "Litman Technologies\.",/, 'description:\n    "Shop phones, laptops and accessories in Kakamega. Order on WhatsApp, with free delivery around Kakamega.",'],
]);

edit("app/layout.tsx", "metadataBase", [
  [/export const metadata: Metadata = \{[\s\S]*?\n\};/, `export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Phones & Laptops in Kakamega, Kenya | Litman Technologies",
    template: \`%s | \${siteConfig.name}\`,
  },
  description: siteConfig.description,
  openGraph: { type: "website", siteName: siteConfig.name, locale: "en_KE" },
  twitter: { card: "summary_large_image" },
};`],
  [/(import \{ fontSans \}[^\n]*\n)/, '$1import { siteUrl } from "@/config/url";\n'],
]);

const meta = (body) => `export const metadata: Metadata = ${body};\n\n`;
const addMeta = (file, body, find = /export default/) =>
  edit(file, "export const metadata", [
    [find, (m) => meta(body) + m],
    [/^/, 'import type { Metadata } from "next";\n'],
  ]);

addMeta("app/(site)/page.tsx", '{ alternates: { canonical: "/" } }');
addMeta("app/(site)/checkout/page.tsx", '{ title: "Checkout", robots: { index: false } }');
addMeta("app/(site)/wishlist/page.tsx", '{ title: "Wishlist", robots: { index: false } }');
addMeta("app/(site)/signin/page.tsx", '{ title: "Sign in", robots: { index: false } }');
addMeta("app/(site)/signup/page.tsx", '{ title: "Create account", robots: { index: false } }');
addMeta("app/(site)/account/page.tsx", '{ title: "My account", robots: { index: false } }');
addMeta("app/(site)/admin/page.tsx", '{ title: "Products admin", robots: { index: false } }');
addMeta("app/(site)/admin/orders/page.tsx", '{ title: "Orders admin", robots: { index: false } }');
addMeta("app/(site)/admin/products/[id]/page.tsx", '{ title: "Edit product", robots: { index: false } }', /\/\/ The id "new"|export default/);

// Home page needs one main heading for search engines
edit("components/Home/index.tsx", "<h1", [
  [/<Hero \/>/, '<h1 className="sr-only">\n        Phones, laptops and accessories in Kakamega, Kenya\n      </h1>\n      <Hero />'],
]);

edit("app/(site)/shop-with-sidebar/page.tsx", "generateMetadata", [
  [/export default/, `export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; brand?: string }>;
}): Promise<Metadata> {
  const { q, brand } = await searchParams;

  return {
    title: brand
      ? \`\${brand} Price in Kenya\`
      : "Shop Phones, Laptops & Accessories",
    description: \`Compare \${brand || "phone, laptop and accessory"} prices and order on WhatsApp from Litman Technologies, Kakamega.\`,
    alternates: {
      canonical: brand
        ? \`/shop-with-sidebar?brand=\${encodeURIComponent(brand)}\`
        : "/shop-with-sidebar",
    },
    // Search result pages stay out of Google
    robots: q ? { index: false } : undefined,
  };
}

export default`],
  [/^/, 'import type { Metadata } from "next";\n'],
]);

edit("app/(site)/category/[slug]/page.tsx", "generateMetadata", [
  [/export default/, `export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCategories()).find((c) => String(c.slug) === slug);

  if (!category) return {};

  return {
    title: \`\${category.title} Prices in Kenya\`,
    description: \`Shop \${category.title} at Litman Technologies, Kakamega. See prices in KES and order on WhatsApp.\`,
    alternates: { canonical: \`/category/\${slug}\` },
  };
}

export default`],
  [/^/, 'import type { Metadata } from "next";\n'],
]);

edit("app/(site)/products/[slug]/page.tsx", "generateMetadata", [
  [/export default/, `export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return {};
  const price = formatPrice(product.discountedPrice ?? product.price);
  const title = \`\${product.title} Price in Kenya - \${price}\`;
  const description = \`Buy \${product.title} for \${price} at Litman Technologies, Kakamega. Order on WhatsApp.\`;
  const image = product.productVariants[0]?.image;

  return {
    title,
    description,
    alternates: { canonical: \`/products/\${slug}\` },
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

export default`],
  [/return <ProductPageClient product=\{serializedProduct\} \/>;/, `const price = product.discountedPrice ?? product.price;
  // Lets Google show the price and stock under the search result
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.shortDescription || product.title,
    sku: product.sku ?? undefined,
    image: product.productVariants.map((v) =>
      new URL(v.image, siteUrl).toString(),
    ),
    offers: {
      "@type": "Offer",
      url: \`\${siteUrl}/products/\${slug}\`,
      priceCurrency: "KES",
      price,
      availability: \`https://schema.org/\${product.quantity > 0 ? "InStock" : "OutOfStock"}\`,
    },
  };

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\\\u003c"),
        }}
        type="application/ld+json"
      />
      <ProductPageClient product={serializedProduct} />
    </>
  );`],
  [/^/, 'import type { Metadata } from "next";\n\nimport { siteUrl } from "@/config/url";\nimport { formatPrice } from "@/utils/formatePrice";\n'],
]);
__LITMAN__

echo "==> 4/5 Adding the orders table to your database"
npx prisma migrate deploy
npx prisma generate

echo "==> 5/5 Formatting and building"
npx eslint --fix app components config utils || true
rm -rf .next
npm run build

cat <<'MSG'

Done. Check it with: npm run dev
Then publish:  git add -A && git commit -m "Orders, admin, SEO and volt icon" && git push
MSG
