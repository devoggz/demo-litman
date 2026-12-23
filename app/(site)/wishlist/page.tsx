import type { Metadata } from "next";

import WishlistClient from "@/components/Shop/WishlistClient";

export const metadata: Metadata = {
  title: "Wishlist",
  robots: { index: false },
};

export default function WishlistPage() {
  return <WishlistClient />;
}
