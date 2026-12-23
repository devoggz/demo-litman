import "dotenv/config";
import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL }) });
const DATA = "app/lib/local-db/data";
const MOVES: Record<string, string[]> = {
  power: [
    "ORAIMO-OCC-1152D", "ORAIMO-OCC-21D+D61", "ORAIMO-OCC-1152D+X93", "ORAIMO-OCC-73D", "ORAIMO-OCC-32D",
    "GENERIC-TYPE-C-CHARGER-12W", "SAFFRON-EXTENSION-T64U", "SAFFRON-EXTENSION-T65U",
    "ITEL-FRIDGE-GUARD", "ITEL-TV-GUARD",
  ],
  audio: ["GENERIC-QUALITY-PODS"],
};

async function main() {
  const apply = process.argv[2] === "apply";
  const read = (name: string) => JSON.parse(fs.readFileSync(`${DATA}/${name}.json`, "utf8"));
  const seed: any[] = read("Products");
  const seedCategories: any[] = read("Categories");
  const categories = await prisma.category.findMany();

  for (const [slug, skus] of Object.entries(MOVES)) {
    const target = categories.find((c) => c.slug === slug);
    if (!target) throw new Error(`No "${slug}" category in the database`);
    for (const sku of skus) {
      const item = seed.find((p) => p.sku === sku);
      if (item) item.category = { title: target.title, slug };
      const product = await prisma.product.findUnique({ where: { sku }, include: { category: true } });
      if (!product) { console.log(`Not in database: ${sku}`); continue; }
      if (product.categoryId === target.id) continue;
      // leave anything you have already re-filed in admin
      if (product.category && product.category.slug !== "accessories") {
        console.log(`Skipped ${product.title}: now in ${product.category.title}`);
        continue;
      }
      console.log(`${product.title}  ->  ${target.title}`);
      if (apply) await prisma.product.update({ where: { sku }, data: { categoryId: target.id } });
    }
  }
  if (!apply) return console.log("\nPreview only. Run: bash fix-categories.sh apply");
  for (const c of seedCategories) c.productCount = seed.filter((p) => p.category?.slug === c.slug).length;
  fs.writeFileSync(`${DATA}/Products.json`, JSON.stringify(seed, null, 2) + "\n");
  fs.writeFileSync(`${DATA}/Categories.json`, JSON.stringify(seedCategories, null, 2) + "\n");
  console.log("\nDatabase and product files updated.");
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
