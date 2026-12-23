import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { currentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import OrderCard, { STATUS_TEXT } from "@/components/Account/OrderCard";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

const STATUSES = ["NEW", "CONFIRMED", "DELIVERED", "CANCELLED"] as const;

export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await currentUser();

  if (!user) redirect("/signin");
  const params = await searchParams;
  const status = STATUSES.find((s) => s === params.status);
  // always filtered by the signed-in user, so nobody sees another person's orders
  const orders = await prisma.order.findMany({
    where: { userId: user.id, ...(status && { status }) },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My orders</h1>
      <nav aria-label="Order status" className="flex gap-2 overflow-x-auto pb-1">
        {[undefined, ...STATUSES].map((s) => (
          <Link
            key={s ?? "ALL"}
            aria-current={status === s ? "true" : undefined}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${status === s ? "border-brand-black bg-brand-black text-brand-neon" : "border-gray-3 bg-white"}`}
            href={s ? `/account/orders?status=${s}` : "/account/orders"}
          >
            {s ? STATUS_TEXT[s] : "All"}
          </Link>
        ))}
      </nav>
      {!orders.length && <p className="rounded-2xl border border-gray-3 bg-white p-6 text-center">No orders here.</p>}
      <ul className="space-y-3">
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </ul>
    </div>
  );
}
