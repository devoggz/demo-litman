const fs = require("fs");
const { execFileSync } = require("child_process");
const SEED = "app/lib/local-db/data/Products.json", DIR = "/images/products-local";
const norm = (s) => s.toUpperCase().replace(/\+/g, " PLUS ").replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
const seed = JSON.parse(fs.readFileSync(SEED, "utf8"));
const needs = (p) => /products-cards|placehold/.test(p.productVariants?.[0]?.image ?? "placehold");
const files = fs.readdirSync("photos-inbox").filter((f) => /\.(jpe?g|png|webp|heic)$/i.test(f))
  // short names first, so an exact product photo beats a shared model photo
  .sort((a, b) => a.length - b.length);
const chosen = new Map();
let added = "";
for (const file of files) {
  const name = norm(file.replace(/\.\w+$/, ""));
  const matches = seed.filter((p) => p.sku && needs(p) && (norm(p.sku) === name || norm(p.sku).startsWith(name + "-")));
  if (!matches.length) { console.log(`No product needs: ${file}`); continue; }
  matches.forEach((p) => chosen.set(p, { file, name }));
}
for (const [p, { file, name }] of chosen) {
  const ext = /heic$/i.test(file) ? "jpg" : file.split(".").pop().toLowerCase();
  const image = `${DIR}/${name}.${ext}`;
  if (/heic$/i.test(file)) execFileSync("sips", ["-s", "format", "jpeg", `photos-inbox/${file}`, "--out", "public" + image], { stdio: "ignore" });
  else fs.copyFileSync(`photos-inbox/${file}`, "public" + image);
  try { execFileSync("sips", ["-Z", "1200", "public" + image], { stdio: "ignore" }); } catch {}
  p.productVariants = [{ ...p.productVariants[0], image }];
  added = image;
}
fs.writeFileSync(SEED, JSON.stringify(seed, null, 2) + "\n");
const left = seed.filter(needs);
fs.writeFileSync("photos-needed.csv", "file name to use,product\n" + left.map((p) => `${p.sku},"${p.title.replace(/"/g, '""')}"`).sort().join("\n") + "\n");
fs.writeFileSync("photos-inbox/.last", added);
console.log(`${chosen.size} products got a photo. ${left.length} still need one: see photos-needed.csv`);
