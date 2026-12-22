import Home from "@/components/Home";

export default async function HomePage() {
  return <Home />;
}

// Refresh the shuffled products hourly
export const revalidate = 3600;
