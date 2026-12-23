import type { Metadata } from "next";

import Link from "next/link";

import { deleteOrder, setOrderStatus } from "@/app/actions/orders";
import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ConfirmButton from "@/components/Admin/ConfirmButton";
import { formatPrice } from "@/utils/formatePrice";

type Item = {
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

const STATUSES = ["NEW", "CONFIRMED", "DELIVERED", "CANCELLED"] as const;
const LABEL = {
  NEW: "New",
  CONFIRMED: "Confirmed",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
const BADGE = {
  NEW: "bg-[#fef3c7] text-[#92400e]",
  CONFIRMED: "bg-[#dbeafe] text-[#1e40af]",
  DELIVERED: "bg-[#dcfce7] text-[#166534]",
  CANCELLED: "bg-gray-2 text-dark-3",
};
// One-tap next steps for each status
const NEXT = {
  NEW: [
    ["CONFIRMED", "Confirm order"],
    ["CANCELLED", "Cancel"],
  ],
  CONFIRMED: [
    ["DELIVERED", "Mark delivered"],
    ["CANCELLED", "Cancel"],
  ],
  DELIVERED: [],
  CANCELLED: [["NEW", "Reopen"]],
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const q = params.q ?? "";
  const status = STATUSES.find((s) => s === params.status);
  const page = Math.max(1, Number(params.page) || 1);
  const where = {
    ...(status && { status }),
    ...(q && {
      reference: { contains: q.trim(), mode: "insensitive" as const },
    }),
  };
  const [orders, total, groups] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 25,
      take: 25,
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const users = await prisma.user.findMany({
    where: { id: { in: orders.flatMap((o) => o.userId ?? []) } },
    select: { id: true, name: true, email: true, phone: true },
  });
  const count = (s: string) =>
    groups.find((g) => g.status === s)?._count._all ?? 0;
  const all = groups.reduce((sum, g) => sum + g._count._all, 0);
  const link = (s = "", n = 1) =>
    `/admin/orders?status=${s}&q=${encodeURIComponent(q)}&page=${n}`;
  const pageLink = "rounded-full border border-gray-3 bg-white px-5 py-2";

  return (
    <>
      <h1 className="text-2xl font-bold">Orders</h1>
      <p className="mb-4 text-sm text-dark-3">
        Check the WhatsApp chat for the reference before you confirm. Confirming
        reduces stock.
      </p>
      <nav
        aria-label="Order status"
        className="mb-4 flex gap-2 overflow-x-auto pb-1"
      >
        {[undefined, ...STATUSES].map((s) => (
          <Link
            key={s ?? "ALL"}
            aria-current={status === s ? "true" : undefined}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${status === s ? "border-brand-black bg-brand-black text-brand-neon" : "border-gray-3 bg-white"}`}
            href={link(s)}
          >
            {s ? LABEL[s] : "All"} ({s ? count(s) : all})
          </Link>
        ))}
      </nav>
      <form className="mb-4 flex gap-2">
        <input name="status" type="hidden" value={status ?? ""} />
        <input
          key={q}
          aria-label="Search orders by reference"
          className="min-w-0 flex-1 rounded-full border border-gray-3 bg-white px-5 py-2"
          defaultValue={q}
          name="q"
          placeholder="Search by order reference"
          type="search"
        />
        <button
          className="rounded-full bg-brand-black px-5 font-bold text-brand-neon"
          type="submit"
        >
          Search
        </button>
      </form>
      {!orders.length && (
        <p className="rounded-2xl border border-gray-3 bg-white p-8 text-center">
          No orders here.
        </p>
      )}
      <ul className="space-y-4">
        {orders.map((order) => {
          const user = users.find((u) => u.id === order.userId);
          const phone = user?.phone?.replace(/\D/g, "").replace(/^0/, "254");

          return (
            <li
              key={order.id}
              className="rounded-2xl border border-gray-3 bg-white p-4"
            >
              <div className="flex flex-wrap items-center gap-3">
                <strong>{order.reference}</strong>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${BADGE[order.status]}`}
                >
                  {LABEL[order.status]}
                </span>
                <span className="text-sm text-dark-3">
                  {order.createdAt.toLocaleString("en-KE", {
                    timeZone: "Africa/Nairobi",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <strong className="ml-auto text-lg">
                  {formatPrice(order.total)}
                </strong>
              </div>
              <p className="mt-1 text-sm">
                {user
                  ? [user.name, user.email].filter(Boolean).join(" · ")
                  : "Guest (details are in the WhatsApp chat)"}
                {phone && (
                  <a
                    className="ml-2 font-semibold underline"
                    href={`https://wa.me/${phone}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    WhatsApp {user?.phone}
                  </a>
                )}
              </p>
              <ul className="my-3 divide-y divide-gray-3 rounded-xl bg-gray-1 px-3 text-sm">
                {(order.items as Item[]).map((item, i) => (
                  <li key={i} className="flex justify-between gap-3 py-2">
                    <span>
                      {item.quantity} ×{" "}
                      <Link
                        className="underline"
                        href={`/products/${item.slug}`}
                      >
                        {item.title}
                      </Link>{" "}
                      {item.options && `(${item.options})`}
                    </span>
                    <span className="whitespace-nowrap">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3">
                {NEXT[order.status].map(([value, label], i) => (
                  <form
                    key={value}
                    action={setOrderStatus.bind(null, order.id)}
                  >
                    <input name="status" type="hidden" value={value} />
                    <button
                      className={`rounded-full px-5 py-2 text-sm font-bold ${i === 0 ? "bg-brand-black text-brand-neon" : "border border-gray-3"}`}
                      type="submit"
                    >
                      {label}
                    </button>
                  </form>
                ))}
                <details className="ml-auto text-sm">
                  <summary className="cursor-pointer font-semibold">
                    More
                  </summary>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <form
                      action={setOrderStatus.bind(null, order.id)}
                      className="flex gap-2"
                    >
                      <select
                        key={order.status}
                        aria-label="Change status"
                        className="rounded-lg border border-gray-3 py-1"
                        defaultValue={order.status}
                        name="status"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {LABEL[s]}
                          </option>
                        ))}
                      </select>
                      <button className="font-semibold underline" type="submit">
                        Update
                      </button>
                    </form>
                    <form action={deleteOrder.bind(null, order.id)}>
                      <ConfirmButton
                        question={`Delete order ${order.reference}?`}
                      />
                    </form>
                  </div>
                </details>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex justify-between font-semibold">
        {page > 1 ? (
          <Link className={pageLink} href={link(status, page - 1)}>
            Newer
          </Link>
        ) : (
          <span />
        )}
        {page * 25 < total && (
          <Link className={pageLink} href={link(status, page + 1)}>
            Older
          </Link>
        )}
      </div>
    </>
  );
}
