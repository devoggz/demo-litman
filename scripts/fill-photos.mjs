import fs from "node:fs";

const SEED = "app/lib/local-db/data/Products.json", DIR = "public/images/products-local";
const STORES = ["https://www.phoneplacekenya.com", "https://saruk.co.ke", "https://www.editech.co.ke", "https://rapidtech.co.ke"];
const UA = { "User-Agent": "Mozilla/5.0 (product photo lookup)" };
const get = (u) => fetch(u, { headers: UA, signal: AbortSignal.timeout(15000) });

const seed = JSON.parse(fs.readFileSync(SEED, "utf8"));
const id = (p) => p.sku || p.slug;
const image = (p) => p.productVariants?.[0]?.image;
const real = (u) => !!u && !u.includes("placehold") && !u.includes("/products-cards/") && (!u.startsWith("/") || fs.existsSync("public" + u));
const setImage = (p, url) => {
  const base = p.productVariants?.[0] ?? { color: "Default", size: "Standard" };
  p.productVariants = [{ ...base, image: url, isDefault: true }];
};

// Your links: sku,url  (an image, or the company's product page, or - to reject)
const links = new Map();
for (const file of ["photo-sources.csv", "product-photos.csv", "photo-todo.csv"]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const [sku, url = ""] = line.split(",");
    if (url.trim()) links.set(sku, url.trim());
  }
}

// Same model, different RAM/storage/CPU = same photo
const model = (title) => title.toLowerCase()
  .replace(/\d+\s*gb graphics|\(?\d+\s*[\/+]\s*\d+\)?|ryzen\s*\d(\s*pro)?|core\s*m\d|\bi[3579]\b|\d+th gen|\b\d+in\b/g, " ")
  .replace(/\b(elitebook|touch|x360|with stylus|black|offer|without charger)\b|[()]/g, " ")
  .split(/\s+/).filter(Boolean).join(" ");

const QUALIFIERS = ["pro", "plus", "max", "ultra", "lite", "air", "mini", "neo", "5g", "yoga", "carbon"];
const words = (s) => s.toLowerCase().replace(/&#?\w+;/g, " ").split(/[^a-z0-9]+/).filter(Boolean);
const ACCESSORY = /\b(case|cover|protector|pouch|skin|sleeve|battery|charger|adapter|screen)\b/i;
function matches(wanted, found) {
  const a = words(wanted), b = new Set(words(found));
  return a.length > 1 && a.every((w) => b.has(w)) && QUALIFIERS.every((q) => a.includes(q) === b.has(q)) &&
    (ACCESSORY.test(wanted) || !ACCESSORY.test(found));
}

async function search(name) {
  for (const store of STORES) {
    try {
      const res = await get(`${store}/wp-json/wc/store/v1/products?per_page=20&search=${encodeURIComponent(name)}`);
      if (!res.ok) continue;
      const hit = (await res.json()).find((r) => r.images?.[0]?.src && matches(name, r.name));
      if (hit) return hit.images[0].src;
    } catch {}
  }
}

async function download(url, sku, depth = 0) {
  const res = await get(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if ((res.headers.get("content-type") ?? "").includes("text/html")) {
    const tag = (await res.text()).match(/<meta[^>]+property=["']og:image["'][^>]*>/i)?.[0];
    const src = tag?.match(/content=["']([^"']+)/i)?.[1];
    if (!src || depth) throw new Error("no product image on that page");
    return download(new URL(src.replace(/&amp;/g, "&"), url).href, sku, 1);
  }
  const data = Buffer.from(await res.arrayBuffer());
  const ext = data[0] === 0xff && data[1] === 0xd8 ? "jpg"
    : data.subarray(1, 4).toString() === "PNG" ? "png"
    : data.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
  if (!ext || data.length < 3000 || data.length > 2_000_000) throw new Error("not a usable image under 2 MB");
  const file = `${sku.replace(/[^A-Za-z0-9+._-]/g, "-")}.${ext}`;
  fs.writeFileSync(`${DIR}/${file}`, new Uint8Array(data));
  return `/images/products-local/${file}`;
}

fs.mkdirSync(DIR, { recursive: true });
for (const p of seed) if (links.get(id(p)) === "-") setImage(p, "https://placehold.co/600x600/png");

const byModel = new Map(seed.filter((p) => real(image(p))).map((p) => [model(p.title), image(p)]));
const searched = new Set(), added = [], errors = [];
for (const p of seed) {
  const sku = id(p), key = model(p.title), link = links.get(sku);
  if (real(image(p)) || link === "-") continue;
  let found;
  try {
    if (link) found = await download(link, sku);
    else if (byModel.has(key)) found = byModel.get(key);
    else if (!searched.has(key)) {
      searched.add(key);
      const url = await search(key);
      if (url) found = await download(url, sku);
    }
  } catch (e) { errors.push(`${sku}: ${e.message}`); }
  if (found) { setImage(p, found); byModel.set(key, found); added.push(p); }
  process.stdout.write(".");
}

fs.writeFileSync(SEED, JSON.stringify(seed, null, 2) + "\n");
const left = seed.filter((p) => !real(image(p)));
fs.writeFileSync("photo-todo.csv", "sku,url,title\n" + left.map((p) =>
  `${id(p)},${links.get(id(p)) ?? ""},${p.title.replace(/,/g, " ")}`).join("\n") + "\n");
fs.writeFileSync("photo-review.html", '<meta charset="utf-8"><body style="font:13px sans-serif;display:flex;flex-wrap:wrap;gap:12px">' +
  added.map((p) => `<figure style="width:200px"><img src="public${image(p)}" style="width:200px;height:200px;object-fit:contain"><figcaption>${p.title}<br><code>${id(p)}</code></figcaption></figure>`).join(""));
console.log(`\nAdded ${added.length}. ${left.length} still need a photo (hidden from the shop): see photo-todo.csv`);
if (errors.length) console.log("Failed:\n" + errors.join("\n"));
