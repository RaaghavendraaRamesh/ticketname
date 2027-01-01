import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { DemoMenu } from "@/components/demo-menu";
import { Nav } from "@/components/nav";
import { getProfile } from "@/lib/supabase/server";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: { default: "TicketName", template: "%s | TicketName" },
  description: "Buy event tickets in Malaysia, and resell them safely at face value or less. Demo.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  return (
    <html lang="en" className={archivo.variable}>
      <body className="pb-24 md:pb-0">
        <header className="sticky top-0 z-10 border-b border-line bg-white">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
            <Link href="/" className="display text-xl">
              Ticket<span className="text-accent">Name</span>
            </Link>
            <div className="flex items-center gap-4">
              <Nav role={profile?.role ?? "fan"} />
              <DemoMenu profile={profile} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
