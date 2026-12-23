"use client";

import Image from "next/image";
import Link from "next/link";

import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/utils/formatePrice";
import { sendWhatsAppOrder } from "@/utils/whatsappOrder";

export default function CheckoutClient() {
  const { cartDetails, totalPrice, removeItem, incrementItem, decrementItem } =
    useCart();
  const items = Object.values(cartDetails ?? {});

  if (!items.length) {
    return (
      <div className="px-4 pb-20 pt-35 text-center lg:pt-28">
        <h1 className="mb-4 text-2xl font-bold text-dark">
          Your cart is empty
        </h1>
        <Link
          className="inline-block rounded-full bg-brand-neon px-6 py-3 font-bold text-brand-black"
          href="/shop-with-sidebar"
        >
          Browse products
        </Link>
      </div>
    );
  }

  const order = () =>
    sendWhatsAppOrder(
      items.map((item) => ({
        id: item.id,
        title: item.name,
        slug: item.slug,
        price: item.price,
        quantity: item.quantity,
        options: [item.color, item.size].filter(Boolean).join(", "),
      })),
    );

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-35 text-dark lg:pt-28">
      <h1 className="mb-1 text-3xl font-bold">Checkout</h1>
      <p className="mb-6">
        Send your order on WhatsApp. We confirm stock, delivery and payment
        there.
      </p>
      <ul className="divide-y divide-gray-3 rounded-2xl border border-gray-3 bg-white">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 p-4">
            {item.image && (
              <Image alt={item.name} height={64} src={item.image} width={64} />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.name}</p>
              <p className="text-sm">{formatPrice(item.price)}</p>
              <div className="mt-1 flex items-center gap-3">
                <button
                  aria-label="Reduce quantity"
                  className="h-8 w-8 rounded border border-gray-3"
                  type="button"
                  onClick={() => decrementItem(item.id)}
                >
                  −
                </button>
                <span>{item.quantity}</span>
                <button
                  aria-label="Increase quantity"
                  className="h-8 w-8 rounded border border-gray-3"
                  type="button"
                  onClick={() => incrementItem(item.id)}
                >
                  +
                </button>
                <button
                  className="text-sm font-semibold text-red"
                  type="button"
                  onClick={() => removeItem(item.id)}
                >
                  Remove
                </button>
              </div>
            </div>
            <p className="font-semibold">
              {formatPrice(item.price * item.quantity)}
            </p>
          </li>
        ))}
      </ul>
      <p className="my-6 flex justify-between text-xl font-bold">
        <span>Total</span>
        <span>{formatPrice(totalPrice)}</span>
      </p>
      <button
        className="w-full rounded-full bg-brand-neon py-4 font-bold text-brand-black"
        type="button"
        onClick={order}
      >
        Order on WhatsApp
      </button>
    </div>
  );
}
