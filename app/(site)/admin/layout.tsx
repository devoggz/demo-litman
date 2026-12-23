import React from "react";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import AdminNav from "@/components/Admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  const newOrders = await prisma.order.count({ where: { status: "NEW" } });

  return (
    <div data-admin className="min-h-screen pb-24 pt-35 text-dark lg:pb-10 lg:pl-56 lg:pt-24">
      <AdminNav newOrders={newOrders} />
      <div className="mx-auto min-w-0 max-w-6xl px-4 sm:px-6 lg:px-8 lg:pt-6">{children}</div>
    </div>
  );
}
