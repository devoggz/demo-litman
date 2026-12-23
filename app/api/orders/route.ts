import { NextRequest, NextResponse } from "next/server";

import { currentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

// Limits spam orders (per server instance)
const hits = new Map<string, { count: number; until: number }>();

function tooMany(ip: string) {
  const hit = hits.get(ip);

  if (!hit || hit.until < Date.now()) {
    hits.set(ip, { count: 1, until: Date.now() + 10 * 60_000 });

    return false;
  }

  return ++hit.count > 20;
}

type Line = { id?: unknown; quantity?: unknown; options?: unknown };

export async function POST(request: NextRequest) {
  const fail = (status: number) => NextResponse.json({ ok: false }, { status });
  const origin = request.headers.get("origin");

  if (origin && new URL(origin).host !== request.headers.get("host"))
    return fail(403);
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local"))
    return fail(429);

  const body = await request.json().catch(() => null);
  const reference = String(body?.reference ?? "");
  const lines: Line[] = Array.isArray(body?.items)
    ? body.items.slice(0, 30)
    : [];

  if (!/^LT-[A-Z0-9]{8}$/.test(reference) || !lines.length) return fail(400);

  // Names and prices always come from the database, never from the browser
  const products = await prisma.product.findMany({
    where: { id: { in: lines.map((line) => String(line.id)) } },
  });
  const items = lines.flatMap((line) => {
    const product = products.find((p) => p.id === String(line.id));
    const quantity = Math.min(
      99,
      Math.max(1, Math.floor(Number(line.quantity)) || 1),
    );

    if (!product) return [];

    return [
      {
        id: product.id,
        title: product.title,
        slug: product.slug,
        price: product.discountedPrice ?? product.price,
        quantity,
        options: String(line.options ?? "").slice(0, 80),
      },
    ];
  });

  if (!items.length) return fail(400);

  await prisma.order.createMany({
    skipDuplicates: true,
    data: [
      {
        reference,
        items,
        total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
        userId: (await currentUser())?.id ?? null,
      },
    ],
  });

  return NextResponse.json({ ok: true });
}
