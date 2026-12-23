import type { Metadata } from "next";

import Link from "next/link";

import { deleteOrder, setOrderStatus } from "@/app/actions/orders";
import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import AdminNav from "@/components/Admin/AdminNav";
import ConfirmButton from "@/components/Admin/ConfirmButton";
import { formatPrice } from "@/utils/formatePrice";

type Item = {
  id: string;
  title: string;
  slug: string;
  price: number;
  quantity: number;
  options?: string;
};

export const metadata: Metadata = {
  title: "Orders admin",
  robots: { index: false },
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 25,
      take: 25,
    }),
    prisma.order.count(),
  ]);
  const users = await prisma.user.findMany({
    where: { id: { in: orders.flatMap((o) => o.userId ?? []) } },
    select: { id: true, name: true, email: true, phone: true },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-35 text-dark lg:pt-28">
      <AdminNav />
      <h1 className="text-2xl font-bold">Orders ({total})</h1>
      <p className="mb-4 text-sm">
        An order appears when a shopper taps Order on WhatsApp. Check the chat
        for its reference before you confirm it. Confirming reduces stock.
      </p>
      {!orders.length && <p>No orders yet.</p>}
      <ul className="space-y-4">
        {orders.map((order) => {
          const user = users.find((u) => u.id === order.userId);

          return (
            <li
              key={order.id}
              className="rounded-2xl border border-gray-3 bg-white p-4"
            >
              <div className="flex flex-wrap justify-between gap-2 font-bold">
                <span>{order.reference}</span>
                <span>
                  {order.createdAt.toLocaleString("en-KE", {
                    timeZone: "Africa/Nairobi",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <p className="text-sm">
                {user
                  ? [user.name, user.phone, user.email]
                      .filter(Boolean)
                      .join(" · ")
                  : "Guest (details are in the WhatsApp chat)"}
              </p>
              <ul className="my-3">
                {(order.items as Item[]).map((item, i) => (
                  <li key={i}>
                    {item.quantity} ×{" "}
                    <Link className="underline" href={`/products/${item.slug}`}>
                      {item.title}
                    </Link>{" "}
                    {item.options && `(${item.options})`} —{" "}
                    {formatPrice(item.price * item.quantity)}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <strong>Total {formatPrice(order.total)}</strong>
                <form
                  action={setOrderStatus.bind(null, order.id)}
                  className="flex gap-2"
                >
                  <select
                    key={order.status}
                    aria-label="Order status"
                    className="rounded-lg border border-gray-3 py-1"
                    defaultValue={order.status}
                    name="status"
                  >
                    <option value="NEW">New</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  <button
                    className="rounded-full bg-brand-black px-4 py-1 font-bold text-brand-neon"
                    type="submit"
                  >
                    Update
                  </button>
                </form>
                <form action={deleteOrder.bind(null, order.id)}>
                  <ConfirmButton
                    question={`Delete order ${order.reference}?`}
                  />
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex justify-between font-semibold">
        {page > 1 ? (
          <Link href={`/admin/orders?page=${page - 1}`}>Newer</Link>
        ) : (
          <span />
        )}
        {page * 25 < total && (
          <Link href={`/admin/orders?page=${page + 1}`}>Older</Link>
        )}
      </div>
    </div>
  );
}
