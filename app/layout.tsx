import type { Metadata } from "next";
import "@fontsource/fraunces/600.css";
import "@fontsource/fraunces/500-italic.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import Link from "next/link";
import Logo from "./Logo";
import Measure from "./Measure";
import FindEvents from "./FindEvents";
import { config } from "@/lib/config";
import "./globals.css";


const TITLE = "Flenjo — Tickets to the soft life";
const DESCRIPTION = "Concerts, comedy, owambes and rooftop nights. Book in seconds, pay by transfer, get your QR ticket.";

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl()),
  title: TITLE,
  description: DESCRIPTION,
  icons: { icon: "/icon.png" },
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Flenjo", locale: "en_NG", url: "/", title: TITLE, description: DESCRIPTION, images: ["/icon.png"] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="top"><div className="wrap">
          <Link href="/" aria-label="Flenjo home"><Logo /></Link>
          <div className="acts"><Link href="/host" className="btn ghost">Host event</Link><FindEvents /></div>
        </div></nav>
        {children}
        <footer className="band"><div className="wrap row between">
          <div><Logo light /><div className="small">Tickets to the soft life.</div></div>
          <div className="small" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Link href="/host" style={{ color: "inherit" }}>For hosts</Link>
            <Link href="/tickets" style={{ color: "inherit" }}>Find my tickets</Link>
            <Link href="/terms" style={{ color: "inherit" }}>Terms</Link>
            <Link href="/privacy" style={{ color: "inherit" }}>Privacy</Link>
            <span>© {new Date().getFullYear()} Flenjo</span>
          </div>
        </div></footer>
        <Measure />
      </body>
    </html>
  );
}
