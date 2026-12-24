import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";
import React from "react";

import PwaApp from "@/components/Common/PwaApp";
import { siteConfig } from "@/config/site";
import { fontSans } from "@/config/fonts";
import { siteUrl } from "@/config/url";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Phones & Laptops in Kakamega, Kenya | Litman Technologies",
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: { type: "website", siteName: siteConfig.name, locale: "en_KE" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Litman", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`,
          }}
        />
      </head>
      <body
        className={clsx(
          "min-h-screen text-foreground bg-background font-sans antialiased",
          fontSans.variable,
        )}
      >
        <div className="relative flex flex-col h-screen">
          <main className="container mx-auto max-w-7xl pt-16 px-1 flex-grow">
            {children}
          </main>
        </div>
        <PwaApp />
      </body>
    </html>
  );
}
