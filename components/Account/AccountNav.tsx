"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, ShoppingBag, Store } from "lucide-react";

import { logout } from "@/app/actions/auth";

const item = "flex w-full flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold lg:flex-row lg:gap-3 lg:px-3 lg:py-3 lg:text-sm";

export default function AccountNav() {
  const path = usePathname();
  const links = [
    { href: "/account", label: "Overview", Icon: LayoutDashboard },
    { href: "/account/orders", label: "My orders", Icon: ShoppingBag },
    { href: "/shop-with-sidebar", label: "Shop", Icon: Store },
  ];

  return (
    <nav aria-label="My account" className="fixed inset-x-0 bottom-0 z-40 flex gap-1 bg-brand-black p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:right-auto lg:top-24 lg:w-56 lg:flex-col lg:p-3">
      {links.map(({ href, label, Icon }) => (
        <Link
          key={href}
          aria-current={path === href ? "page" : undefined}
          className={`${item} flex-1 lg:flex-none ${path === href ? "bg-brand-neon text-brand-black" : "text-white hover:bg-white/10"}`}
          href={href}
        >
          <Icon aria-hidden className="h-5 w-5" />
          {label}
        </Link>
      ))}
      <form action={logout} className="flex-1 lg:mt-auto lg:flex-none">
        <button className={`${item} text-white hover:bg-white/10`} type="submit">
          <LogOut aria-hidden className="h-5 w-5" />
          Sign out
        </button>
      </form>
    </nav>
  );
}
