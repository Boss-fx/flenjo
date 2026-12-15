import type { Metadata } from "next";
import FindTickets from "./FindTickets";

export const metadata: Metadata = {
  title: "Find my tickets · Flenjo",
  description: "Lost your Flenjo ticket email? Enter your email and we'll send your order links again.",
  alternates: { canonical: "/tickets" },
};

export default function Tickets() {
  return (
    <main className="band"><div className="wrap" style={{ maxWidth: 560, display: "block" }}>
      <h1 style={{ fontSize: "clamp(30px,4vw,42px)" }}>Find my tickets</h1>
      <p className="mut">Enter the email you used when you booked. We&apos;ll email you a link to each of your recent orders, with your QR tickets for confirmed ones.</p>
      <FindTickets />
    </div></main>
  );
}
