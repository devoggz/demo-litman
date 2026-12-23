#!/usr/bin/env bash
# Run from the project root (demo-litman):
#   bash product-photos.sh find                    # search for photos (changes nothing)
#   bash product-photos.sh apply                   # download the reviewed photos into public/
#   bash product-photos.sh db https://your-site    # after deploying: update the database and audit
set -euo pipefail
[ -f package.json ] && [ -f prisma/schema.prisma ] || { echo "Run this from the demo-litman folder."; exit 1; }
[ -f .env ] && grep -q '^DATABASE_URL=' .env || { echo ".env needs your production DATABASE_URL."; exit 1; }
case "${1:-}" in find|apply|db) ;; *) sed -n '2,5p' "$0"; exit 1;; esac
[ -d node_modules ] || npm install
grep -qxF '.photo-backup-*' .gitignore || printf '\n.photo-backup-*\n' >> .gitignore
mkdir -p scripts
cat > scripts/product-photos.ts <<'TS'
import "dotenv/config";
import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL }) });
const CSV = "product-photos.csv", DIR = "public/images/products-local", SEED = "app/lib/local-db/data/Products.json";
// WooCommerce shops with a public product search. Add your suppliers here.
const STORES = ["https://www.phoneplacekenya.com", "https://saruk.co.ke", "https://www.editech.co.ke", "https://rapidtech.co.ke"];
const UA = { "User-Agent": "Mozilla/5.0 (product photo lookup)" };

const local = (u: string) => u.startsWith("/images/") && fs.existsSync("public" + u);
const broken = (u?: string) => !u || u.includes("placehold.co") || (u.startsWith("/images/") && !local(u));
const needs = (p: any) => broken(((p.productVariants ?? []) as any[])[0]?.image);

// ---- strict matching: a wrong photo is worse than a missing one ----
const QUALIFIERS = ["pro", "plus", "max", "ultra", "lite", "air", "mini", "se", "neo", "5g", "yoga", "carbon"];
const ACCESSORY = /\b(case|cover|protector|pouch|skin|sleeve|battery|charger|adapter|screen)\b/i;
const tokens = (title: string) =>
  title.toLowerCase()
    .replace(/&#?\w+;/g, " ").replace(/\([^)]*\)/g, " ")
    .replace(/ryzen\s*\d(\s*pro)?|windows\s*\d+(\s*pro)?|core\s*(i\d|m\d)|\bi[3579]\b/g, " ")
    .replace(/\d+\s*(gb|tb)?\s*[\/+]\s*\d+\s*(gb|tb)?|\d+(\.\d+)?\s*(gb|tb|inch|in\b|"|th gen)/g, " ")
    .replace(/\+/g, " plus ")
    .replace(/\b(elitebook|thinkpad|latitude|laptop|refurbished|with|and|the|for|new|offer|touch|x360|all|sim|cards|graphics|pentium|stylus|black|blue|green)\b/g, " ")
    .split(/[^a-z0-9]+/).filter(Boolean);

export function matches(wanted: string, found: string) {
  const a = tokens(wanted), b = new Set(tokens(found));
  return a.length > 1 && a.every((t) => b.has(t)) &&
    QUALIFIERS.every((q) => a.includes(q) === b.has(q)) &&
    (ACCESSORY.test(wanted) || !ACCESSORY.test(found));
}

async function search(title: string) {
  const query = encodeURIComponent(tokens(title).slice(0, 5).join(" "));
  for (const store of STORES) {
    try {
      const res = await fetch(`${store}/wp-json/wc/store/v1/products?per_page=20&search=${query}`, { headers: UA, signal: AbortSignal.timeout(15000) });
      if (!res.ok) continue;
      const hit = ((await res.json()) as any[]).find((r) => r.images?.[0]?.src && matches(title, r.name));
      if (hit) return { url: hit.images[0].src as string, matched: String(hit.name), store };
    } catch { /* store unreachable or has no public search */ }
  }
  return null;
}

// ---- CSV: sku,url,matched title ----
type Row = { sku: string; url: string; matched: string };
function readCsv(): Map<string, Row> {
  const rows = new Map<string, Row>();
  for (const file of ["photo-sources.csv", CSV]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const [sku, url = "", ...rest] = line.split(",");
      if (sku && sku !== "sku" && (url || !rows.has(sku))) rows.set(sku, { sku, url: url.trim(), matched: rest.join(",") });
    }
  }
  return rows;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function find() {
  const rows = readCsv();
  const todo = (await prisma.product.findMany({ orderBy: { title: "asc" } })).filter(needs);
  console.log(`${todo.length} products need a photo.`);
  let cards = "", missing = 0;
  for (const [i, p] of todo.entries()) {
    const sku = p.sku || p.slug;
    let row = rows.get(sku);
    if (!row?.url) {
      const hit = await search(p.title);
      row = { sku, url: hit?.url ?? "", matched: hit ? `${hit.matched.replace(/[,\r\n]/g, " ")} (${new URL(hit.store).hostname})` : "" };
      rows.set(sku, row);
    }
    if (!row.url || row.url === "-") missing++;
    else cards += `<figure style="width:220px"><img src="${esc(row.url)}" style="width:220px;height:220px;object-fit:contain"><figcaption><b>${esc(p.title)}</b><br>${esc(row.matched)}<br><code>${esc(sku)}</code></figcaption></figure>`;
    process.stdout.write(`\r${i + 1}/${todo.length} `);
  }
  fs.writeFileSync(CSV, "sku,url,matched\n" + [...rows.values()].map((r) => `${r.sku},${r.url},${r.matched}`).join("\n") + "\n");
  fs.writeFileSync("photo-review.html", `<meta charset="utf-8"><body style="font:13px sans-serif;display:flex;flex-wrap:wrap;gap:12px">${cards}`);
  console.log(`\nFound ${todo.length - missing}, still missing ${missing}.\n1. Open photo-review.html and replace any wrong link in ${CSV} with - \n2. Paste links for the empty rows, then: bash product-photos.sh apply`);
}

function extension(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.subarray(1, 4).toString() === "PNG") return "png";
  if (b.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

async function apply() {
  const rows = readCsv();
  const seed: any[] = JSON.parse(fs.readFileSync(SEED, "utf8"));
  fs.mkdirSync(DIR, { recursive: true });
  let saved = 0; const failed: string[] = [];
  for (const p of seed) {
    const sku = p.sku || p.slug;
    // drop extra variants that point at files which do not exist
    if (!needs(p)) { p.productVariants = p.productVariants.filter((v: any) => !broken(v.image)); continue; }
    const url = rows.get(sku)?.url;
    if (!url || url === "-") continue;
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
      const data = Buffer.from(await res.arrayBuffer());
      const ext = extension(data);
      if (!res.ok || !ext || data.length < 3000 || data.length > 2_000_000) throw new Error("not a usable JPG, PNG or WebP under 2 MB");
      const file = `${sku.replace(/[^A-Za-z0-9+._-]/g, "-")}.${ext}`;
      fs.writeFileSync(`${DIR}/${file}`, data);
      const base = p.productVariants?.[0] ?? { color: "Default", size: "Standard" };
      p.productVariants = [{ ...base, image: `/images/products-local/${file}`, isDefault: true }];
      saved++;
    } catch (e: any) { failed.push(`${sku}: ${e.message}`); }
  }
  fs.writeFileSync(SEED, JSON.stringify(seed, null, 2) + "\n");
  const left = seed.filter(needs).map((p) => p.sku || p.slug);
  fs.writeFileSync("missing-photos.csv", left.map((s) => `${s},`).join("\n") + "\n");
  console.log(`Saved ${saved} photos. ${left.length} products still have none (missing-photos.csv).`);
  if (failed.length) console.log("Failed links:\n" + failed.join("\n"));
  console.log("Next: git add -A && git commit -m 'Add product photos' && git push\nWait for the deploy, then: bash product-photos.sh db https://your-site");
}

async function db(site: string) {
  if (!/^https?:\/\//.test(site)) throw new Error("Give your live site address, e.g. https://demo.vercel.app");
  const live = async (u: string) => {
    try {
      const r = await fetch(new URL(u, site), { headers: UA, signal: AbortSignal.timeout(20000) });
      return r.ok && (r.headers.get("content-type") ?? "").startsWith("image/");
    } catch { return false; }
  };
  const seed = new Map<string, any>(JSON.parse(fs.readFileSync(SEED, "utf8")).map((p: any) => [p.sku || p.slug, p]));
  const products = await prisma.product.findMany();
  fs.writeFileSync(`.photo-backup-${Date.now()}.json`, JSON.stringify(products.map((p) => ({ id: p.id, productVariants: p.productVariants })), null, 2));
  let updated = 0; const bad: string[] = [];
  for (const p of products) {
    let variants = (p.productVariants ?? []) as any[];
    const next = seed.get(p.sku || p.slug)?.productVariants as any[] | undefined;
    const alive: any[] = [];
    for (const v of variants) if (v.image && !v.image.includes("placehold.co") && (await live(v.image))) alive.push(v);
    let result = alive;
    // only replace when nothing works, so photos you uploaded in admin are kept
    if (!alive.length && next?.[0] && !next[0].image.includes("placehold.co") && (await live(next[0].image))) result = next;
    if (!result.length) { bad.push(`${p.sku || p.slug}  ${p.title}`); continue; }
    result = result.map((v, i) => ({ ...v, isDefault: i === 0 }));
    if (JSON.stringify(result) !== JSON.stringify(variants)) {
      await prisma.product.update({ where: { id: p.id }, data: { productVariants: result } });
      updated++;
    }
  }
  fs.writeFileSync("missing-photos-live.txt", bad.join("\n") + "\n");
  console.log(`Updated ${updated} products. ${products.length - bad.length}/${products.length} have a working photo on ${site}.`);
  if (bad.length) console.log(`${bad.length} still have no photo: see missing-photos-live.txt`);
  console.log("Pages refresh within a few minutes (redeploy to refresh at once).");
}

const [command, site = ""] = process.argv.slice(2);
(command === "find" ? find() : command === "apply" ? apply() : db(site))
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
TS
npx tsx scripts/product-photos.ts "$@"
