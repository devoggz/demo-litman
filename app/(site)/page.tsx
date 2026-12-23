import type { Metadata } from "next";

import Home from "@/components/Home";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  return <Home />;
}

// Refresh the shuffled products hourly
export const revalidate = 3600;
