import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/app/lib/prisma";

const COOKIE = "session";
const DAYS = 7;

function sign(value: string) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32)
    throw new Error("AUTH_SECRET is missing or too short");

  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");

  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");

  return timingSafeEqual(
    new Uint8Array(scryptSync(password, salt, 64)),
    new Uint8Array(Buffer.from(hash, "hex")),
  );
}

export async function startSession(userId: string) {
  const value = `${userId}.${Date.now() + DAYS * 86_400_000}`;

  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 86_400,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const [id, expires, signature] =
    (await cookies()).get(COOKIE)?.value.split(".") ?? [];

  if (!signature || Number(expires) < Date.now()) return null;
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);

  if (
    given.length !== expected.length ||
    !timingSafeEqual(new Uint8Array(given), new Uint8Array(expected))
  )
    return null;

  return prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true },
  });
}

export async function requireAdmin() {
  const user = await currentUser();

  if (!user) redirect("/signin");
  if (user.role !== "ADMIN") redirect("/account");

  return user;
}
