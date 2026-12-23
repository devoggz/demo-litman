"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Plus, ShoppingBag } from "lucide-react";

export default function AdminNav({ newOrders }: { newOrders: number }) {
  const path = usePathname();
  const links = [
    { href: "/admin", label: "Overview", Icon: LayoutDashboard, active: path === "/admin" },
    { href: "/admin/orders", label: "Orders", Icon: ShoppingBag, active: path.startsWith("/admin/orders"), badge: newOrders },
    { href: "/admin/products", label: "Products", Icon: Package, active: path.startsWith("/admin/products") && path !== "/admin/products/new" },
    { href: "/admin/products/new", label: "Add", Icon: Plus, active: path === "/admin/products/new" },
  ];

  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-40 flex gap-1 bg-brand-black p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:sticky lg:top-28 lg:flex-col lg:self-start lg:rounded-2xl lg:pb-2"
    >
      {links.map(({ href, label, Icon, active, badge }) => (
        <Link
          key={href}
          aria-current={active ? "page" : undefined}
          className={`relative flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold lg:flex-none lg:flex-row lg:gap-3 lg:px-3 lg:py-3 lg:text-sm ${active ? "bg-brand-neon text-brand-black" : "text-white hover:bg-white/10"}`}
          href={href}
        >
          <Icon aria-hidden className="h-5 w-5" />
          {label}
          {!!badge && (
            <span className="absolute right-2 top-1 rounded-full bg-red px-2 text-xs text-white lg:static lg:ml-auto">
              {badge}
              <span className="sr-only"> new</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
