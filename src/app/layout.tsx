import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
});
const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "DecideAI — the decision ledger",
  description:
    "A weighted decision matrix you can build by hand or have AI draft from a plain-English story. Options, criteria, weights, scores, and a reasoned verdict — every figure stays yours to edit.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${plexSans.variable} ${plexMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col antialiased">
        <header className="sticky top-0 z-20 border-b-2 border-ink/85 bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
            <Link href="/" className="group flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-semibold tracking-tight text-ink">
                Decide<span className="italic text-accent">AI</span>
              </span>
              <span className="hidden ledger-label sm:block">est. 2026 · the decision ledger</span>
            </Link>
            <Link
              href="/"
              className="ledger-label transition-colors hover:text-accent"
            >
              ✦ My ledger
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-auto border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-6 text-center">
            <p className="ledger-label">
              the arithmetic is the verdict — the assistant only drafts the argument
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
