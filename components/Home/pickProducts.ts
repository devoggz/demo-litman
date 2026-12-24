import { getAllProducts } from "@/components/get-api-data/product";
import { Product } from "@/types/product";

const imageOf = (p: Product) =>
  (p.productVariants?.find((v) => v.isDefault) ?? p.productVariants?.[0])
    ?.image ?? "";

const hasPhoto = (p: Product) =>
  Boolean(imageOf(p)) && !imageOf(p).includes("placehold");

const isPng = (p: Product) => /\.png$/i.test(imageOf(p));

// Same order for a whole day, so the server render stays stable
function shuffle<T>(items: T[], seed: number) {
  const list = [...items];
  let s = seed;

  for (let i = list.length - 1; i > 0; i--) {
    s = (s * 48271) % 2147483647;
    const j = s % (i + 1);

    [list[i], list[j]] = [list[j], list[i]];
  }

  return list;
}

// Takes one product from each category in turn
function mixByCategory(products: Product[], day: number) {
  const groups = new Map<string, Product[]>();

  for (const p of shuffle(products, day)) {
    const key = p.category?.title ?? "Other";

    groups.set(key, [...(groups.get(key) ?? []), p]);
  }

  const mixed: Product[] = [];
  const queues = shuffle([...groups.values()], day + 1);

  while (queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();

      if (next) mixed.push(next);
    }
  }

  return mixed;
}

export async function getHomePicks() {
  const all = (await getAllProducts()).filter(hasPhoto);
  const real = all.filter((p) => !String(p.id).startsWith("prod_"));
  const day = Math.floor(Date.now() / 86_400_000);

  const newArrivals = mixByCategory(real.length >= 14 ? real : all, day).slice(0, 8);
  const shown = new Set(newArrivals.map((p) => p.id));
  const bestSellers = mixByCategory(
    all.filter((p) => isPng(p) && !shown.has(p.id)),
    day,
  ).slice(0, 6);

  return { newArrivals, bestSellers };
}
