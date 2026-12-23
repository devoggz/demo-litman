"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { UserIcon } from "./icons";

export default function AccountButton({ className }: { className: string }) {
  const pathname = usePathname();
  const [user, setUser] = useState<{ name: string | null } | null>(null);

  // Re-check after each page change, so signing in or out shows at once
  useEffect(() => {
    fetch("/api/me")
      .then((response) => response.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, [pathname]);

  const label = user ? "My account" : "Sign in";

  return (
    <Link
      aria-label={label}
      className={`${className} sm:!w-auto sm:gap-1.5 sm:px-3`}
      href={user ? "/account" : "/signin"}
      title={label}
    >
      <UserIcon />
      <span className="hidden text-sm font-semibold sm:inline">
        {user ? "Account" : "Sign in"}
      </span>
    </Link>
  );
}
