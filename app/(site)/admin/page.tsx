import type { Metadata } from "next";

import Link from "next/link";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { formatPrice } from "@/utils/formatePrice";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
const panel = "rounded-2xl border border-gray-3 bg-white p-4 sm:p-5";

export default async function DashboardPage() {
  await requireAdmin();
  const now = Date.now();
  const [waiting, sales, week, recent, restock, out, noPhoto] = await Promise.all([
    prisma.order.count({ where: { status: "NEW" } }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { in: ["CONFIRMED", "DELIVERED"] }, createdAt: { gte: new Date(now - 30 * DAY) } },
    }),
    prisma.order.findMany({
      where: { status: { not: "CANCELLED" }, createdAt: { gte: new Date(now - 7 * DAY) } },
      select: { createdAt: true },
    }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.product.findMany({ where: { quantity: { lt: 3 } }, orderBy: { quantity: "asc" }, take: 6 }),
    prisma.product.count({ where: { quantity: { lte: 0 } } }),
    prisma.product.count({
      where: {
        OR: ["/products-cards/", "placehold"].map((text) => ({
          productVariants: { path: ["0", "image"], string_contains: text },
        })),
      },
    }),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now - (6 - i) * DAY);

    return {
      name: date.toLocaleDateString("en-KE", { weekday: "short", timeZone: "Africa/Nairobi" }),
      count: week.filter((o) => dayKey(o.createdAt) === dayKey(date)).length,
    };
  });
  const top = Math.max(1, ...days.map((d) => d.count));
  const stats = [
    ["Sales, last 30 days", formatPrice(sales._sum.total ?? 0), "/admin/orders"],
    ["Out of stock", out, "/admin/products?stock=out"],
    ["Need a photo", noPhoto, "/admin/products?stock=photo"],
  ] as const;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Today at the shop</h1>

      <Link className="flex items-center justify-between gap-4 rounded-2xl bg-brand-black p-5 text-white" href="/admin/orders?status=NEW">
        <span>
          <span className="block text-4xl font-bold text-brand-neon">{waiting}</span>
          {waiting === 1 ? "order waiting for you" : "orders waiting for you"}
        </span>
        <span className="rounded-full bg-brand-neon px-4 py-2 text-sm font-bold text-brand-black">
          {waiting ? "Confirm orders" : "View orders"}
        </span>
      </Link>

      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(([label, value, href]) => (
          <Link key={label} className={`${panel} hover:border-brand-black`} href={href}>
            <span className="block text-sm text-dark-3">{label}</span>
            <span className="text-2xl font-bold">{value}</span>
          </Link>
        ))}
      </div>

      <section className={panel}>
        <h2 className="mb-3 font-bold">Orders this week</h2>
        <ol className="flex h-36 items-end gap-2">
          {days.map((d) => (
            <li key={d.name} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs">
              <span className="font-bold">{d.count}</span>
              <span className="w-full rounded-t-md bg-brand-neon" style={{ height: `${(d.count / top) * 70}%`, minHeight: 2 }} />
              <span className="text-dark-3">{d.name}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className={panel}>
          <h2 className="mb-2 font-bold">Latest orders</h2>
          {!recent.length && <p className="text-sm text-dark-3">No orders yet. New ones show up here.</p>}
          <ul className="divide-y divide-gray-3">
            {recent.map((o) => (
              <li key={o.id}>
                <Link className="flex justify-between gap-3 py-3 text-sm" href={`/admin/orders?q=${o.reference}`}>
                  <span>
                    <strong className="block">{o.reference}</strong>
                    <span className="capitalize text-dark-3">{o.status.toLowerCase()}</span>
                  </span>
                  <span className="font-semibold">{formatPrice(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className={panel}>
          <h2 className="mb-2 font-bold">Restock soon</h2>
          {!restock.length && <p className="text-sm text-dark-3">Everything has 3 or more in stock.</p>}
          <ul className="divide-y divide-gray-3">
            {restock.map((p) => (
              <li key={p.id}>
                <Link className="flex justify-between gap-3 py-3 text-sm" href={`/admin/products/${p.id}`}>
                  <span className="min-w-0 truncate">{p.title}</span>
                  <span className="whitespace-nowrap font-bold">{p.quantity} left</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
