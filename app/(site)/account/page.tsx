import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { currentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import OrderCard from "@/components/Account/OrderCard";
import { formatPrice } from "@/utils/formatePrice";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const user = await currentUser();

  if (!user) redirect("/signin");
  const orders = await prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const open = orders.filter((o) => o.status === "NEW" || o.status === "CONFIRMED").length;
  const spent = orders.filter((o) => o.status === "DELIVERED").reduce((sum, o) => sum + o.total, 0);
  const stats = [
    ["Orders in progress", open],
    ["All orders", orders.length],
    ["Spent on delivered orders", formatPrice(spent)],
  ] as const;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Hello, {user.name || "there"}</h1>
        <p className="text-sm text-dark-3">{user.email}</p>
      </div>
      {user.role === "ADMIN" && (
        <Link className="block font-semibold underline" href="/admin">Open the admin dashboard</Link>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <Link key={label} className="rounded-2xl border border-gray-3 bg-white p-4" href="/account/orders">
            <span className="block text-sm text-dark-3">{label}</span>
            <span className="text-2xl font-bold">{value}</span>
          </Link>
        ))}
      </div>
      <h2 className="font-bold">Latest order</h2>
      {orders[0] ? (
        <ul><OrderCard order={orders[0]} /></ul>
      ) : (
        <p className="rounded-2xl border border-gray-3 bg-white p-6 text-center">
          No orders yet. <Link className="underline" href="/shop-with-sidebar">Browse the shop</Link>
        </p>
      )}
    </div>
  );
}
