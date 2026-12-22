import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: "CascadeMap: who in the family should be tested next?",
  description:
    "Draw your family, enter the genetic results you know, and see every relative's chance of carrying the family variant, whose test would tell the family the most, and a letter for each person.",
};

export const viewport: Viewport = { themeColor: "#2c4fa3", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded z-50">
          Skip to content
        </a>
        <header className="border-b border-line bg-white/90 backdrop-blur sticky top-0 z-30">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-lg tracking-tight">
              <Logo />
              CascadeMap
            </Link>
            <ul className="flex items-center gap-1 text-sm sm:gap-2 sm:text-base">
              <li><Link className="rounded-md px-2 py-1.5 hover:bg-brand-soft sm:px-3" href="/planner">Planner</Link></li>
              <li><Link className="rounded-md px-2 py-1.5 hover:bg-brand-soft sm:px-3" href="/learn">Learn</Link></li>
              <li><Link className="rounded-md px-2 py-1.5 hover:bg-brand-soft sm:px-3" href="/method">Method</Link></li>
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-muted space-y-1">
            <p>
              CascadeMap is an educational prototype. It is not genetic counselling, medical advice or a medical device. Talk
              to a doctor or genetic counsellor before acting on any result.
            </p>
            <p>No account, no storage: the family tree lives in your browser tab and is sent only to compute the numbers.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
