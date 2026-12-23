// Storefront client: only returns products that have a real photo.
// Admin and checkout use "@/app/lib/prisma", which sees everything.
import { prisma } from "@/app/lib/prisma";

const first = (text: string) => ({
  productVariants: { path: ["0", "image"], string_contains: text },
});
const WITH_PHOTO = { AND: [first("/")], NOT: first("placehold") };
const filter = ({ args, query }: any) => {
  args.where = { ...args.where, AND: [args.where?.AND ?? {}, WITH_PHOTO] };

  return query(args);
};

export const localDB: any = prisma.$extends({
  query: {
    product: { findMany: filter, findUnique: filter, count: filter },
  },
});
