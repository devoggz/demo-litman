import type { Metadata } from "next";

import CheckoutClient from "@/components/Shop/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
