import React from "react";
import { redirect } from "next/navigation";

import { currentUser } from "@/app/lib/auth";
import AccountNav from "@/components/Account/AccountNav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!(await currentUser())) redirect("/signin");

  return (
    <div data-admin className="min-h-screen pb-24 pt-35 text-dark lg:pb-10 lg:pl-56 lg:pt-24">
      <AccountNav />
      <div className="mx-auto min-w-0 max-w-4xl px-4 sm:px-6 lg:px-8 lg:pt-6">{children}</div>
    </div>
  );
}
