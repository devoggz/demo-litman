import "dotenv/config";
import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL }),
});

const read = (name: string): any[] => {
  const file = `app/lib/local-db/data/${name}.json`;

  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
};
const date = (value?: string) => (value ? new Date(value) : new Date());

async function main() {
  await prisma.category.createMany({
    skipDuplicates: true,
    data: read("Categories").map((c) => ({
      id: c.id, title: c.title, slug: String(c.slug?.current ?? c.slug), image: c.image ?? "",
      description: c.description ?? "", productCount: c.productCount ?? 0, postCount: c.postCount ?? 0,
    })),
  });
  const categories = await prisma.category.findMany();
  const categoryId = (c: any) =>
    categories.find((x) => x.slug === String(c?.slug?.current ?? c?.slug) || x.title === c?.title)?.id ?? null;

  // Products hidden for lacking a photo stay hidden from the database too
  await prisma.product.createMany({
    skipDuplicates: true,
    data: read("Products").map((p) => ({
      id: p.id, title: p.title, shortDescription: p.shortDescription ?? "", description: p.description ?? null,
      price: Math.round(p.price), discountedPrice: p.discountedPrice ? Math.round(p.discountedPrice) : null,
      slug: p.slug, sku: p.sku || null, quantity: p.quantity ?? 0, body: p.body ?? null,
      tags: p.tags ?? [], offers: p.offers ?? [], productVariants: p.productVariants ?? [],
      additionalInformation: p.additionalInformation ?? [], customAttributes: p.customAttributes ?? [],
      categoryId: categoryId(p.category), updatedAt: date(p.updatedAt),
    })),
  });

  const products = await prisma.product.findMany({ select: { id: true, slug: true } });
  const ids = new Set(products.map((p) => p.id));
  const slugs = new Set(products.map((p) => p.slug));
  const productId = (id: string) => (ids.has(id) ? id : products[0]?.id);

  await prisma.review.createMany({
    skipDuplicates: true,
    data: read("reviews").filter((r) => slugs.has(r.productSlug)).map((r) => ({
      id: r.id, productSlug: r.productSlug, userName: r.userName, userEmail: r.userEmail,
      rating: r.rating, comment: r.comment, isApproved: r.isApproved, createdAt: date(r.createdAt),
    })),
  });
  await prisma.heroBanner.createMany({
    skipDuplicates: true,
    data: read("heroBanners").map(({ product, createdAt, updatedAt, ...b }) => ({
      ...b, productId: productId(b.productId), createdAt: date(createdAt), updatedAt: date(updatedAt),
    })),
  });
  await prisma.heroSlider.createMany({
    skipDuplicates: true,
    data: read("heroSliders").map(({ product, createdAt, updatedAt, ...s }) => ({
      ...s, productId: productId(s.productId), createdAt: date(createdAt), updatedAt: date(updatedAt),
    })),
  });
  await prisma.headerSetting.createMany({ skipDuplicates: true, data: read("headerSettings") });

  // Explicit ids were inserted, so move the counters past them
  for (const table of ["Category", "HeroBanner", "HeroSlider", "HeaderSetting"]) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM "${table}"`,
    );
  }
  console.log(`Database has ${await prisma.product.count()} products in ${await prisma.category.count()} categories.`);
}

main().finally(() => prisma.$disconnect());
