import type { Metadata } from "next";

import Link from "next/link";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Litman Technologies sells phones, laptops and accessories in Kakamega, Kenya.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="space-y-4 text-dark">
      <h1 className="text-3xl font-bold">About Litman Technologies</h1>
      <p>
        We sell phones, laptops and accessories in Kakamega, with free delivery
        around town.
      </p>
      <p>
        Call us on{" "}
        <a className="underline" href="tel:+254701699766">
          +254 701 699 766
        </a>
        .
      </p>
      <Link
        className="inline-block rounded-full bg-brand-neon px-6 py-3 font-bold text-brand-black"
        href="/shop-with-sidebar"
      >
        Shop now
      </Link>
    </div>
  );
}
