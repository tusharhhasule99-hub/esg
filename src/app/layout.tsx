import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const body = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ESG Citation Extractor",
  description: "Morningstar research helper — extract verbatim ESG citations from company PDFs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable}`}>
        <div className="app-shell">
          <header className="topbar">
            <div className="brand">
              ESG Citation Extractor
              <span>Morningstar research helper</span>
            </div>
            <nav className="nav-links">
              <Link href="/">Analyze</Link>
              <Link href="/methodologies">Methodologies</Link>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
