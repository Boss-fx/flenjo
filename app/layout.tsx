import type { Metadata } from "next";
import "@fontsource/fraunces/600.css";
import "@fontsource/fraunces/500-italic.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import Link from "next/link";
import Logo from "./Logo";
import "./globals.css";


export const metadata: Metadata = {
  title: "Flenjo — Tickets to the soft life",
  description: "Concerts, comedy, owambes and rooftop nights. Book in seconds, pay by transfer, get your QR ticket.",
  icons: { icon: "/icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="top"><div className="wrap">
          <Link href="/" aria-label="Flenjo home"><Logo /></Link>
          <Link href="/#events" className="btn ghost">Find events</Link>
        </div></nav>
        {children}
        <footer className="band"><div className="wrap row between">
          <div><Logo light /><div className="small">Tickets to the soft life.</div></div>
          <div className="small">© {new Date().getFullYear()} Flenjo</div>
        </div></footer>
      </body>
    </html>
  );
}
