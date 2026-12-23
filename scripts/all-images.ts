import "dotenv/config";
import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL }) });
const SEED = "app/lib/local-db/data/Products.json", CARDS = "/images/products-cards";

const key = (p: any): string => p.sku || p.slug;
const first = (p: any): string | undefined => (p.productVariants as any[] | null)?.[0]?.image;
// a real photo: not empty, not a placeholder, not a generated card, and the file exists
const photo = (u?: string) =>
  !!u && !u.includes("placehold") && !u.startsWith(CARDS) && (!u.startsWith("/") || fs.existsSync("public" + u));
const cardPath = (p: any) => `${CARDS}/${key(p).replace(/\+/g, "-plus-").replace(/[^A-Za-z0-9._-]/g, "-")}.svg`;
const xml = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function card(title: string) {
  const lines: string[] = [];
  for (const word of title.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last && `${last} ${word}`.length <= 22) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const text = lines.slice(0, 5)
    .map((l, i) => `<text x="300" y="${270 + i * 46 - (Math.min(lines.length, 5) - 1) * 23}" font-size="36" font-weight="bold" fill="#111827">${xml(l)}</text>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" font-family="Arial, sans-serif" text-anchor="middle"><rect width="600" height="600" fill="#f3f4f6"/><text x="300" y="80" font-size="22" fill="#6b7280">LITMAN TECHNOLOGIES</text>${text}<text x="300" y="540" font-size="22" fill="#6b7280">Photo coming soon</text></svg>\n`;
}

function choose(variants: any[], image: string) {
  const base = variants[0] ?? { color: "Default", size: "Standard" };
  const others = variants.slice(1).filter((v) => photo(v.image) && v.image !== image);

  return [{ ...base, image, isDefault: true }, ...others.map((v) => ({ ...v, isDefault: false }))];
}

async function cards() {
  const seed: any[] = JSON.parse(fs.readFileSync(SEED, "utf8"));
  const known = new Set(seed.map(key));
  // products added in admin are not in the seed file, so take them from the database
  const extra = (await prisma.product.findMany()).filter((p) => !known.has(key(p)) && !photo(first(p)));
  fs.mkdirSync("public" + CARDS, { recursive: true });
  let made = 0;
  for (const p of [...seed, ...extra]) {
    if (photo(first(p))) continue;
    fs.writeFileSync("public" + cardPath(p), card(p.title));
    p.productVariants = choose((p.productVariants as any[]) ?? [], cardPath(p));
    made++;
  }
  fs.writeFileSync(SEED, JSON.stringify(seed, null, 2) + "\n");
  console.log(`${made} products use a name card; the rest have real photos.`);
}

async function sync(site: string) {
  const seed = new Map<string, any>(JSON.parse(fs.readFileSync(SEED, "utf8")).map((p: any) => [key(p), p]));
  const products = await prisma.product.findMany();
  fs.writeFileSync(`.photo-backup-${Date.now()}.json`, JSON.stringify(products.map((p) => ({ id: p.id, productVariants: p.productVariants })), null, 2));
  let updated = 0;
  const missing: string[] = [];
  for (const p of products) {
    const current = first(p);
    if (photo(current)) continue; // keeps photos you uploaded in admin
    const wanted = first(seed.get(key(p)) ?? {});
    const image = photo(wanted) ? wanted! : cardPath(p);
    if (!fs.existsSync("public" + image) && image.startsWith("/")) { missing.push(key(p)); continue; }
    if (image === current) continue;
    await prisma.product.update({ where: { id: p.id }, data: { productVariants: choose((p.productVariants as any[]) ?? [], image) } });
    updated++;
  }
  console.log(`Updated ${updated} of ${products.length} products.`);
  if (missing.length) console.log(`No image file for: ${missing.join(", ")} (run the script again)`);

  // check what the live site really serves, and say why when it fails
  const bad: string[] = [];
  for (const p of await prisma.product.findMany()) {
    const url = new URL(first(p) || "/missing", site).href;
    try {
      const r = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(20000) });
      if (!r.ok || !(r.headers.get("content-type") ?? "").startsWith("image/")) bad.push(`${key(p)}  HTTP ${r.status}  ${url}`);
    } catch (e: any) {
      bad.push(`${key(p)}  ${e.cause?.code ?? e.message}  ${url}`);
    }
  }
  fs.writeFileSync("missing-photos-live.txt", bad.join("\n") + "\n");
  console.log(`${products.length - bad.length}/${products.length} images load on ${site}.`);
  if (bad.length) console.log(`First failure: ${bad[0]}\nFull list: missing-photos-live.txt`);
}

const [mode, site = ""] = process.argv.slice(2);
(mode === "cards" ? cards() : sync(site))
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
