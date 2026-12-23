import type { Metadata } from "next";

import Link from "next/link";
import { redirect } from "next/navigation";

import { logout } from "@/app/actions/auth";
import { currentUser } from "@/app/lib/auth";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false },
};

export default async function AccountPage() {
  const user = await currentUser();

  if (!user) redirect("/signin");

  return (
    <div className="px-4 pb-20 pt-35 lg:pt-28">
      <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-gray-3 bg-white p-6 text-dark">
        <h1 className="text-2xl font-bold">Hello, {user.name}</h1>
        <p>{user.email}</p>
        {user.role === "ADMIN" && (
          <Link className="block font-bold underline" href="/admin">
            Manage products
          </Link>
        )}
        <form action={logout}>
          <button
            className="rounded-full border border-gray-3 px-5 py-2 font-semibold"
            type="submit"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
