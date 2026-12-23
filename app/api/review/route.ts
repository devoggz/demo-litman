import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/app/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { productSlug } = await req.json();
    const review = await prisma.review.findMany({
      where: { productSlug: String(productSlug), isApproved: true },
      orderBy: { createdAt: "desc" },
      // Reviewer email addresses stay on the server
      omit: { userEmail: true },
    });

    return NextResponse.json({ review }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
