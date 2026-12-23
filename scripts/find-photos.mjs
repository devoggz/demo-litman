import fs from "node:fs";
import sharp from "sharp";

const SEED = "app/lib/local-db/data/Products.json", DIR = "/images/products-local";
const load = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : d);
const save = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + "\n");
const seed = load(SEED), cache = load(".photo-search.json", {}), used = load(".photo-used.json", {});

// reject.txt: one SKU per line. Those get the next candidate instead.
const rejected = fs.existsSync("reject.txt") ? fs.readFileSync("reject.txt", "utf8").split(/\s+/).filter(Boolean) : [];
const bad = load(".photo-bad.json", []);
for (const p of seed) if (rejected.includes(p.sku) && used[p.sku]) {
  bad.push(used[p.sku].url);
  delete used[p.sku];
  p.productVariants = [{ ...p.productVariants[0], image: "https://placehold.co/600x600" }];
}
save(".photo-bad.json", bad);
if (rejected.length) fs.writeFileSync("reject.txt", "");

// variants that differ only in RAM, storage or CPU share a search
const model = (t) => t.toLowerCase()
  .replace(/\d+\s*gb graphics|\(?\d+\s*\/\s*\d+(gb)?\)?|\(\d+\+\d+\)|ryzen\s*\d(\s*pro)?|core\s*m\d|\bi[3579]\b|\d+th gen|\b\d+in\b|\d\.\d+"/g, " ")
  .replace(/([a-z0-9])\+(?![a-z0-9])/g, "$1 plus")
  .replace(/\b(touch|x360|with stylus|black|offer|without charger|new)\b|[()",]/g, " ")
  .replace(/\s+/g, " ").trim();
const words = (s) => s.toLowerCase().replace(/([a-z0-9])\+(?![a-z0-9])/g, "$1 plus").split(/[^a-z0-9]+/).filter(Boolean);
const QUALIFIERS = ["pro", "plus", "max", "ultra", "lite", "mini", "neo", "yoga", "carbon"];
const EXTRAS = /\b(case|cover|protector|pouch|skin|sleeve|replacement|screen|keyboard|housing|manual)\b/i;
function matches(want, title) {
  const a = words(want), b = new Set(words(title)), joined = words(title).join("");
  const has = (w) => b.has(w) || (/\d/.test(w) && w.length > 2 && joined.includes(w));
  return has(a[0]) && a.filter((w) => /\d/.test(w)).every(has) &&
    a.filter(has).length >= Math.ceil(a.length * 0.75) &&
    QUALIFIERS.every((q) => a.includes(q) === b.has(q)) && (EXTRAS.test(want) || !EXTRAS.test(title));
}
const OFFICIAL = /oraimo|itel|tecno|infinix|oppo|vivo|samsung|mi\.com|lenovo|hp\.com|dell|apple|logitech|asus|havit/i;

async function search(q) {
  if (cache[q]) return cache[q];
  const res = await fetch("https://google.serper.dev/images", {
    method: "POST",
    headers: { "X-API-KEY": process.env.SERPER_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ q: `${q} product white background`, gl: "ke", num: 20 }),
  });
  if (!res.ok) throw Object.assign(new Error(`Search failed: HTTP ${res.status} (check your key and credits)`), { fatal: true });
  cache[q] = (await res.json()).images ?? [];
  save(".photo-search.json", cache);
  return cache[q];
}

async function fetchPhoto(url) {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) return null;
  const data = Buffer.from(await res.arrayBuffer());
  const info = await sharp(data).metadata();
  if (!["jpeg", "png", "webp"].includes(info.format) || Math.max(info.width, info.height) < 450) return null;
  // the outer edge must be white (or transparent, which becomes white)
  const px = await sharp(data).flatten({ background: "#fff" }).toColourspace("srgb").resize(100, 100, { fit: "fill" }).raw().toBuffer();
  let edge = 0, white = 0;
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) {
    if (x > 1 && x < 98 && y > 1 && y < 98) continue;
    const i = (y * 100 + x) * 3;
    edge++;
    if (px[i] > 238 && px[i + 1] > 238 && px[i + 2] > 238) white++;
  }
  if (white / edge < 0.92) return null;
  return sharp(data).flatten({ background: "#fff" }).resize(1000, 1000, { fit: "contain", background: "#fff" }).webp({ quality: 85 }).toBuffer();
}

fs.mkdirSync("public" + DIR, { recursive: true });
const needs = (p) => /products-cards|placehold/.test(p.productVariants?.[0]?.image ?? "placehold");
const done = new Map();
for (const p of seed.filter((p) => p.sku && needs(p))) {
  const q = model(p.title);
  try {
    if (!done.has(q)) {
      const list = (await search(q)).filter((r) => matches(q, r.title ?? "") && !bad.includes(r.imageUrl))
        .sort((a, b) => OFFICIAL.test(b.domain ?? "") - OFFICIAL.test(a.domain ?? ""));
      for (const r of list) {
        const photo = await fetchPhoto(r.imageUrl).catch(() => null);
        if (!photo) continue;
        const image = `${DIR}/${p.sku.replace(/[^A-Za-z0-9._-]/g, "-")}.webp`;
        fs.writeFileSync("public" + image, photo);
        done.set(q, { image, url: r.imageUrl, page: r.link, title: r.title });
        break;
      }
    }
  } catch (e) {
    if (e.fatal) { console.log(e.message); break; }
  }
  const hit = done.get(q);
  if (hit) {
    p.productVariants = [{ ...p.productVariants[0], image: hit.image }];
    used[p.sku] = hit;
  }
  process.stdout.write(hit ? "+" : "-");
}
save(SEED, seed);
save(".photo-used.json", used);
const esc = (s = "") => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
fs.writeFileSync("photo-review.html", '<meta charset="utf-8"><body style="font:13px sans-serif;display:flex;flex-wrap:wrap;gap:12px">' +
  seed.filter((p) => used[p.sku]).map((p) => `<figure style="width:220px;margin:0"><img src="public${used[p.sku].image}" style="width:220px;border:1px solid #ddd"><figcaption><b>${esc(p.title)}</b><br>${p.sku}<br><a href="${esc(used[p.sku].page)}">${esc(used[p.sku].title)}</a></figcaption></figure>`).join(""));
const left = seed.filter(needs);
fs.writeFileSync("photos-needed.csv", "sku,product\n" + left.map((p) => `${p.sku},"${p.title.replace(/"/g, '""')}"`).join("\n") + "\n");
console.log(`\n${Object.keys(used).length} photos found. ${left.length} not found: see photos-needed.csv`);
