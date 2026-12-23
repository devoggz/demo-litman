// The data loaders already use Prisma-style queries, so this is now the real client.
// Typed loosely like the old JSON client, because the site's types predate the schema.
import { prisma } from "@/app/lib/prisma";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const localDB: any = prisma;
