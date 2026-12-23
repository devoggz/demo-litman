"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

const STATUSES = ["NEW", "CONFIRMED", "DELIVERED", "CANCELLED"] as const;

type Item = { id: string; quantity: number };

// Confirmed and delivered orders take stock; moving back returns it
export async function setOrderStatus(id: string, form: FormData) {
  await requireAdmin();
  const status = STATUSES.find((s) => s === form.get("status"));

  if (!status) return;
  const take = status === "CONFIRMED" || status === "DELIVERED";

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.update({ where: { id }, data: { status } });
    // Flip the flag first, so a double click cannot adjust stock twice
    const changed = await tx.order.updateMany({
      where: { id, stockDeducted: !take },
      data: { stockDeducted: take },
    });

    if (!changed.count) return;
    for (const item of order.items as Item[]) {
      const product = await tx.product.findUnique({ where: { id: item.id } });

      if (!product) continue;
      await tx.product.update({
        where: { id: item.id },
        data: {
          quantity: take
            ? Math.max(0, product.quantity - item.quantity)
            : product.quantity + item.quantity,
        },
      });
    }
  });
  revalidateTag("products");
  revalidatePath("/", "layout");
}

export async function deleteOrder(id: string) {
  await requireAdmin();
  await prisma.order.delete({ where: { id } });
  revalidatePath("/admin/orders");
}
