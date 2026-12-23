import type { Metadata } from "next";

import AuthForm from "@/components/Auth/AuthForm";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default function Page() {
  return <AuthForm mode="signin" />;
}
