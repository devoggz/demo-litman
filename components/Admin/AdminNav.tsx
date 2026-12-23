"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, Plus, ShoppingBag } from "lucide-react";

export default function AdminNav({ newOrders }: { newOrders: number }) {
  const path = usePathname();
  const links = [
    {
      href: "/admin",
      label: "Products",
      Icon: Package,
      active: path === "/admin" || /^\/admin\/products\/(?!new)/.test(path),
    },
    {
      href: "/admin/orders",
      label: "Orders",
      Icon: ShoppingBag,
      active: path.startsWith("/admin/orders"),
      badge: newOrders,
    },
    {
      href: "/admin/products/new",
      label: "Add product",
      Icon: Plus,
      active: path === "/admin/products/new",
    },
  ];

  return (
    <nav
      aria-label="Admin"
      className="flex gap-1 self-start overflow-x-auto rounded-2xl bg-brand-black p-2 lg:sticky lg:top-28 lg:flex-col"
    >
      {links.map(({ href, label, Icon, active, badge }) => (
        <Link
          key={href}
          aria-current={active ? "page" : undefined}
          className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-3 text-sm font-semibold lg:flex-none lg:justify-start ${active ? "bg-brand-neon text-brand-black" : "text-white hover:bg-white/10"}`}
          href={href}
        >
          <Icon aria-hidden className="h-4 w-4" />
          {label}
          {!!badge && (
            <span className="rounded-full bg-red px-2 text-xs text-white lg:ml-auto">
              {badge}
              <span className="sr-only"> new</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
