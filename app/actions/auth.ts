"use server";

import { redirect } from "next/navigation";

import {
  checkPassword,
  endSession,
  hashPassword,
  startSession,
} from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

type State = { error: string };

// Slows password guessing (per server instance)
const tries = new Map<string, { count: number; until: number }>();

function blocked(email: string) {
  const t = tries.get(email);

  if (!t || t.until < Date.now()) {
    tries.set(email, { count: 1, until: Date.now() + 15 * 60_000 });

    return false;
  }

  return ++t.count > 8;
}

const read = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();

export async function register(_: State, form: FormData): Promise<State> {
  const name = read(form, "name");
  const email = read(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!name || !/^\S+@\S+\.\S+$/.test(email))
    return { error: "Enter your name and a valid email." };
  if (password.length < 8 || password.length > 128)
    return { error: "Use a password of 8 to 128 characters." };
  if (await prisma.user.findUnique({ where: { email } }))
    return { error: "That email already has an account." };

  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: read(form, "phone") || null,
      passwordHash: hashPassword(password),
    },
  });

  await startSession(user.id);
  redirect("/account");
}

export async function login(_: State, form: FormData): Promise<State> {
  const email = read(form, "email").toLowerCase();

  if (blocked(email))
    return { error: "Too many attempts. Try again in 15 minutes." };
  const user = await prisma.user.findUnique({ where: { email } });

  if (
    !user?.passwordHash ||
    !checkPassword(String(form.get("password") ?? ""), user.passwordHash)
  )
    return { error: "Wrong email or password." };

  tries.delete(email);
  await startSession(user.id);
  redirect(user.role === "ADMIN" ? "/admin" : "/account");
}

export async function logout() {
  await endSession();
  redirect("/");
}
