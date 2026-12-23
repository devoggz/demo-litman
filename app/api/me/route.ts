import { NextResponse } from "next/server";

import { currentUser } from "@/app/lib/auth";

export async function GET() {
  const user = await currentUser();

  return NextResponse.json(
    { user: user ? { name: user.name, role: user.role } : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
