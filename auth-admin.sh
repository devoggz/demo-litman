#!/usr/bin/env bash
# Run from the project root AFTER setup-database.sh has finished successfully.
set -euo pipefail
S=prisma/schema.prisma
[ -f app/lib/prisma.ts ] && ls prisma/migrations/*/migration.sql >/dev/null 2>&1 || { echo "Finish setup-database.sh first (no migration found)."; exit 1; }
B=".backup-$(date +%Y%m%d-%H%M%S)-auth"; mkdir -p "$B"
tar cf "$B/before.tar" $S next.config.js components/Header/MainHeader.tsx .env
mkdir -p app/actions app/api/images/\[id\] components/Auth components/Admin scripts \
  "app/(site)/signin" "app/(site)/signup" "app/(site)/account" "app/(site)/admin/products/[id]"

cat > app/lib/auth.ts <<'TS'
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/app/lib/prisma";

const COOKIE = "session";
const DAYS = 7;

function sign(value: string) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is missing or too short");

  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");

  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");

  return timingSafeEqual(new Uint8Array(scryptSync(password, salt, 64)), new Uint8Array(Buffer.from(hash, "hex")));
}

export async function startSession(userId: string) {
  const value = `${userId}.${Date.now() + DAYS * 86_400_000}`;

  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: DAYS * 86_400,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const [id, expires, signature] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];

  if (!signature || Number(expires) < Date.now()) return null;
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);

  if (given.length !== expected.length || !timingSafeEqual(new Uint8Array(given), new Uint8Array(expected))) return null;

  return prisma.user.findUnique({ where: { id }, select: { id: true, email: true, name: true, role: true } });
}

export async function requireAdmin() {
  const user = await currentUser();

  if (!user) redirect("/signin");
  if (user.role !== "ADMIN") redirect("/account");

  return user;
}
TS

cat > app/actions/auth.ts <<'TS'
"use server";

import { redirect } from "next/navigation";

import { checkPassword, endSession, hashPassword, startSession } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

type State = { error: string };

// Slows password guessing (per server instance)
const tries = new Map<string, { count: number; until: number }>();

function blocked(email: string) {
  const t = tries.get(email);

  if (!t || t.until < Date.now()) {
    tries.set(email, { count: 1, until: Date.now() + 15 * 60_000 });

    return false;
  }

  return ++t.count > 8;
}

const read = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function register(_: State, form: FormData): Promise<State> {
  const name = read(form, "name");
  const email = read(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter your name and a valid email." };
  if (password.length < 8 || password.length > 128) return { error: "Use a password of 8 to 128 characters." };
  if (await prisma.user.findUnique({ where: { email } })) return { error: "That email already has an account." };

  const user = await prisma.user.create({
    data: { name, email, phone: read(form, "phone") || null, passwordHash: hashPassword(password) },
  });

  await startSession(user.id);
  redirect("/account");
}

export async function login(_: State, form: FormData): Promise<State> {
  const email = read(form, "email").toLowerCase();

  if (blocked(email)) return { error: "Too many attempts. Try again in 15 minutes." };
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user?.passwordHash || !checkPassword(String(form.get("password") ?? ""), user.passwordHash))
    return { error: "Wrong email or password." };

  tries.delete(email);
  await startSession(user.id);
  redirect(user.role === "ADMIN" ? "/admin" : "/account");
}

export async function logout() {
  await endSession();
  redirect("/");
}
TS

cat > components/Auth/AuthForm.tsx <<'TSX'
"use client";

import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";

import { login, register } from "@/app/actions/auth";

export const input = "w-full rounded-lg border border-gray-3 bg-white px-4 py-3 text-base text-dark outline-none focus:border-brand-neon";
export const button = "w-full rounded-full bg-brand-black px-6 py-3 font-bold text-brand-neon disabled:opacity-60";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return <button className={button} disabled={pending} type="submit">{pending ? "Please wait..." : label}</button>;
}

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const signup = mode === "signup";
  const [state, action] = useFormState(signup ? register : login, { error: "" });

  return (
    <div className="px-4 pb-20 pt-35 lg:pt-28">
      <form action={action} className="mx-auto max-w-md space-y-4 rounded-2xl border border-gray-3 bg-white p-6">
        <h1 className="text-2xl font-bold text-dark">{signup ? "Create account" : "Sign in"}</h1>
        {signup && <input required aria-label="Full name" autoComplete="name" className={input} name="name" placeholder="Full name" />}
        <input required aria-label="Email" autoComplete="email" className={input} name="email" placeholder="Email" type="email" />
        {signup && <input aria-label="Phone" autoComplete="tel" className={input} name="phone" placeholder="Phone (optional)" type="tel" />}
        <input required aria-label="Password" autoComplete={signup ? "new-password" : "current-password"} className={input} minLength={8} name="password" placeholder="Password" type="password" />
        {state.error && <p className="text-sm font-semibold text-red" role="alert">{state.error}</p>}
        <Submit label={signup ? "Create account" : "Sign in"} />
        <p className="text-center text-sm text-dark">
          {signup ? "Already registered? " : "New here? "}
          <Link className="font-bold underline" href={signup ? "/signin" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link>
        </p>
      </form>
    </div>
  );
}
TSX
for m in signin signup; do cat > "app/(site)/$m/page.tsx" <<TSX
import AuthForm from "@/components/Auth/AuthForm";

export default function Page() {
  return <AuthForm mode="$m" />;
}
TSX
done

cat > "app/(site)/account/page.tsx" <<'TSX'
import Link from "next/link";
import { redirect } from "next/navigation";

import { logout } from "@/app/actions/auth";
import { currentUser } from "@/app/lib/auth";

export default async function AccountPage() {
  const user = await currentUser();

  if (!user) redirect("/signin");

  return (
    <div className="px-4 pb-20 pt-35 lg:pt-28">
      <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-gray-3 bg-white p-6 text-dark">
        <h1 className="text-2xl font-bold">Hello, {user.name}</h1>
        <p>{user.email}</p>
        {user.role === "ADMIN" && <Link className="block font-bold underline" href="/admin">Manage products</Link>}
        <form action={logout}>
          <button className="rounded-full border border-gray-3 px-5 py-2 font-semibold" type="submit">Sign out</button>
        </form>
      </div>
    </div>
  );
}
TSX

cat > app/actions/products.ts <<'TS'
"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

const slugify = (s: string) => s.toLowerCase().replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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

export async function saveProduct(id: string | null, _: { error: string }, form: FormData) {
  await requireAdmin();
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const title = text("title");
  const price = Number(text("price"));
  const quantity = Number(text("quantity") || 0);
  const sale = text("discountedPrice") ? Number(text("discountedPrice")) : null;
  const sku = text("sku") || null;

  if (!title || !Number.isInteger(price) || price <= 0) return { error: "Enter a title and a whole price above 0." };
  if (!Number.isInteger(quantity) || quantity < 0) return { error: "Stock must be 0 or more." };
  if (sale !== null && (!Number.isInteger(sale) || sale <= 0 || sale >= price)) return { error: "Sale price must be below the price." };
  if (sku && (await prisma.product.findFirst({ where: { sku, NOT: { id: id ?? "" } } }))) return { error: "That SKU is already used." };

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
    title, price, quantity, sku, categoryId, discountedPrice: sale,
    shortDescription: description, description,
    productVariants: [{ color: "Default", size: "Standard", isDefault: true, ...variants[0], image }, ...variants.slice(1)],
  };

  if (id) {
    await prisma.product.update({ where: { id }, data: { ...data, ...(old?.description === description ? {} : { body: null }) } });
  } else {
    let slug = slugify(title) || "product";

    if (await prisma.product.findUnique({ where: { slug } })) slug += `-${Date.now().toString(36)}`;
    await prisma.product.create({ data: { ...data, slug, tags: [title.split(" ")[0]] } });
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
TS

cat > components/Admin/ProductForm.tsx <<'TSX'
"use client";

import { useFormState, useFormStatus } from "react-dom";

import { saveProduct } from "@/app/actions/products";
import { button, input } from "@/components/Auth/AuthForm";

type Props = {
  categories: { id: number; title: string }[];
  product?: {
    id: string; title: string; price: number; discountedPrice: number | null; quantity: number;
    sku: string | null; description: string | null; categoryId: number | null; image: string;
  };
};

function Save() {
  const { pending } = useFormStatus();

  return <button className={button} disabled={pending} type="submit">{pending ? "Saving..." : "Save product"}</button>;
}

export default function ProductForm({ categories, product }: Props) {
  const [state, action] = useFormState(saveProduct.bind(null, product?.id ?? null), { error: "" });
  const field = (label: string, name: string, value: string | number | null | undefined, type = "text", required = false) => (
    <label className="block text-sm font-semibold text-dark">
      {label}
      <input className={input} defaultValue={value ?? ""} min={type === "number" ? 0 : undefined} name={name} required={required} type={type} />
    </label>
  );

  return (
    <form action={action} className="space-y-4 rounded-2xl border border-gray-3 bg-white p-6">
      {field("Title (start with the brand)", "title", product?.title, "text", true)}
      <div className="grid gap-4 sm:grid-cols-3">
        {field("Price (KES)", "price", product?.price, "number", true)}
        {field("Sale price", "discountedPrice", product?.discountedPrice, "number")}
        {field("Stock", "quantity", product?.quantity ?? 1, "number")}
      </div>
      {field("SKU", "sku", product?.sku)}
      <label className="block text-sm font-semibold text-dark">
        Category
        <select className={input} defaultValue={product?.categoryId ?? ""} name="categoryId">
          <option value="">None</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold text-dark">
        Description
        <textarea className={input} defaultValue={product?.description ?? ""} name="description" rows={4} />
      </label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {product?.image && <img alt={product.title} className="h-32 w-32 rounded-lg object-contain" src={product.image} />}
      <label className="block text-sm font-semibold text-dark">
        Upload image (JPG, PNG or WebP, up to 2 MB)
        <input accept="image/jpeg,image/png,image/webp" className={input} name="image" type="file" />
      </label>
      {field("Or image link", "imageUrl", "")}
      {state.error && <p className="text-sm font-semibold text-red" role="alert">{state.error}</p>}
      <Save />
    </form>
  );
}
TSX

cat > components/Admin/DeleteButton.tsx <<'TSX'
"use client";

import { useTransition } from "react";

import { deleteProduct } from "@/app/actions/products";

export default function DeleteButton({ id, title }: { id: string; title: string }) {
  const [pending, start] = useTransition();

  return (
    <button
      className="font-semibold text-red disabled:opacity-50"
      disabled={pending}
      type="button"
      onClick={() => {
        if (window.confirm(`Delete "${title}"? Any home banner using it is removed too.`))
          start(() => { void deleteProduct(id); });
      }}
    >
      Delete
    </button>
  );
}
TSX

cat > "app/(site)/admin/page.tsx" <<'TSX'
import Link from "next/link";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import DeleteButton from "@/components/Admin/DeleteButton";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const { q = "", page = "1" } = await searchParams;
  const current = Math.max(1, Number(page) || 1);
  const where = { title: { contains: q, mode: "insensitive" as const } };
  const [products, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (current - 1) * 25, take: 25 }),
    prisma.product.count({ where }),
  ]);
  const link = (n: number) => `/admin?q=${encodeURIComponent(q)}&page=${n}`;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-35 text-dark lg:pt-28">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products ({total})</h1>
        <Link className="rounded-full bg-brand-neon px-5 py-2 font-bold text-brand-black" href="/admin/products/new">Add product</Link>
      </div>
      <form className="mb-4">
        <input aria-label="Search products" className="w-full rounded-lg border border-gray-3 bg-white px-4 py-2" defaultValue={q} name="q" placeholder="Search by title, then press Enter" />
      </form>
      <ul className="divide-y divide-gray-3 rounded-2xl border border-gray-3 bg-white">
        {products.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
            <span className="min-w-0 flex-1 font-semibold">{p.title}</span>
            <span>KES {p.price.toLocaleString("en-US")}</span>
            <span className="text-sm">Stock {p.quantity}</span>
            <Link className="font-semibold underline" href={`/admin/products/${p.id}`}>Edit</Link>
            <DeleteButton id={p.id} title={p.title} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between font-semibold">
        {current > 1 ? <Link href={link(current - 1)}>Previous</Link> : <span />}
        {current * 25 < total && <Link href={link(current + 1)}>Next</Link>}
      </div>
    </div>
  );
}
TSX

cat > "app/(site)/admin/products/[id]/page.tsx" <<'TSX'
import { notFound } from "next/navigation";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ProductForm from "@/components/Admin/ProductForm";

// The id "new" creates a product
export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const product = id === "new" ? null : await prisma.product.findUnique({ where: { id } });

  if (id !== "new" && !product) notFound();
  const categories = await prisma.category.findMany({ orderBy: { title: "asc" } });

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-35 lg:pt-28">
      <h1 className="mb-4 text-2xl font-bold text-dark">{product ? "Edit product" : "Add product"}</h1>
      <ProductForm
        categories={categories}
        product={product ? { ...product, image: (product.productVariants as any[])?.[0]?.image ?? "" } : undefined}
      />
    </div>
  );
}
TSX

cat > "app/api/images/[id]/route.ts" <<'TS'
import { prisma } from "@/app/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = await prisma.productImage.findUnique({ where: { id: (await params).id } });

  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
TS

cat > scripts/make-admin.ts <<'TS'
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client";

const email = process.argv[2]?.toLowerCase();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  if (!email) throw new Error("Usage: npm run make-admin -- you@example.com");
  await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  console.log(`${email} is now an admin.`);
}

main().finally(() => prisma.$disconnect());
TS

grep -q "model ProductImage" $S || cat >> $S <<'PRISMA'

model ProductImage {
  id        String   @id @default(cuid())
  type      String
  data      Bytes
  createdAt DateTime @default(now())
}
PRISMA

node <<'JS'
const fs = require("fs");
const edit = (f, fn) => fs.writeFileSync(f, fn(fs.readFileSync(f, "utf8")));
edit("next.config.js", s => s.includes("bodySizeLimit") ? s : s.replace(/const nextConfig = \{/, 'const nextConfig = {\n  experimental: { serverActions: { bodySizeLimit: "3mb" } },'));
edit("components/Header/MainHeader.tsx", s => {
  if (s.includes('href="/account"')) return s;
  s = s.replace("MenuIcon, SearchIcon", "MenuIcon, SearchIcon, UserIcon");
  return s.replace("<ThemeToggle />\n", '<ThemeToggle />\n            <Link aria-label="Account" className={iconButton} href="/account">\n              <UserIcon />\n            </Link>\n');
});
const p = JSON.parse(fs.readFileSync("package.json", "utf8"));
p.scripts["make-admin"] = "tsx scripts/make-admin.ts";
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n");
JS
grep -q '^AUTH_SECRET=' .env || printf '\nAUTH_SECRET="%s"\n' "$(node -p 'require("crypto").randomBytes(32).toString("hex")')" >> .env

npx prisma migrate dev --name product_images
npx prisma generate
rm -rf .next
echo "Done. Start the site, create your account at /signup, then run: npm run make-admin -- your@email"
echo "On your host, add AUTH_SECRET (copy it from .env) next to DATABASE_URL."
