import Link from "next/link";

import { formatPrice } from "@/utils/formatePrice";

type Item = { title: string; slug: string; price: number; quantity: number; options?: string };
type Order = { reference: string; status: string; total: number; items: unknown; createdAt: Date };

const STEPS = ["NEW", "CONFIRMED", "DELIVERED"];
const STEP_NAMES = ["Placed", "Confirmed", "Delivered"];
export const STATUS_TEXT: Record<string, string> = {
  NEW: "Waiting for confirmation",
  CONFIRMED: "Confirmed",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export default function OrderCard({ order }: { order: Order }) {
  const step = STEPS.indexOf(order.status);

  return (
    <li className="rounded-2xl border border-gray-3 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <strong className="block">{order.reference}</strong>
          <span className="text-sm text-dark-3">
            {order.createdAt.toLocaleDateString("en-KE", { dateStyle: "medium", timeZone: "Africa/Nairobi" })}
          </span>
        </div>
        <strong>{formatPrice(order.total)}</strong>
      </div>
      <p className="mt-2 text-sm font-semibold">{STATUS_TEXT[order.status]}</p>
      {step >= 0 && (
        <ol aria-label="Order progress" className="mt-2 grid grid-cols-3 gap-1 text-xs">
          {STEP_NAMES.map((name, i) => (
            <li key={name} aria-current={i === step ? "step" : undefined}>
              <span className={`mb-1 block h-1.5 rounded-full ${i <= step ? "bg-brand-neon" : "bg-gray-3"}`} />
              <span className={i <= step ? "font-semibold" : "text-dark-3"}>{name}</span>
            </li>
          ))}
        </ol>
      )}
      <ul className="mt-3 divide-y divide-gray-3 text-sm">
        {(order.items as Item[]).map((item, i) => (
          <li key={i} className="flex justify-between gap-3 py-2">
            <span>
              {item.quantity} × <Link className="underline" href={`/products/${item.slug}`}>{item.title}</Link>
              {item.options && ` (${item.options})`}
            </span>
            <span className="whitespace-nowrap">{formatPrice(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
