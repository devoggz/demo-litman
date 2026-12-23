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
    <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 pt-35 text-dark lg:grid-cols-[220px_1fr] lg:pt-28">
      <AdminNav newOrders={newOrders} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
