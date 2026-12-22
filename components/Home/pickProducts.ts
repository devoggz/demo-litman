import { getAllProducts } from "@/components/get-api-data/product";
import { Product } from "@/types/product";

const hasPhoto = (p: Product) => {
  const image = p.productVariants?.[0]?.image;

  return Boolean(image) && !image.includes("placehold");
};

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
export async function getHomePicks() {
  const all = (await getAllProducts()).filter(hasPhoto);
  const real = all.filter((p) => !String(p.id).startsWith("prod_"));
  const day = Math.floor(Date.now() / 86_400_000);
  const groups = new Map<string, Product[]>();

  for (const p of shuffle(real.length >= 14 ? real : all, day)) {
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

  return { newArrivals: mixed.slice(0, 8), bestSellers: mixed.slice(8, 14) };
}
