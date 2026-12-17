import type { Metadata } from "next";
import Link from "next/link";
import { db, EventRow } from "@/lib/db";
import { config } from "@/lib/config";
import { naira } from "@/lib/util";
import PartnerForm from "./PartnerForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "List your event on Flenjo",
  description: "Sell tickets for your concert, party, comedy show or owambe on Flenjo: bank-transfer checkout, QR tickets by email and a phone door scanner.",
  alternates: { canonical: "/partner" },
  openGraph: { title: "List your event on Flenjo", url: "/partner" },
};

const STEPS = [
  ["Create your host account", "Free, with no password: we email you a sign-in link. Add the bank account you want your ticket sales paid into."],
  ["Request a checkout", "Add your event, ticket types and flyer. We review it, usually within a day, and your checkout page goes live. No flyer? We make you a Flenjo cover sized for the event page, Instagram and link previews."],
  ["Buyers pay by bank transfer", "No card needed. Tickets are held while the buyer transfers; each payment is checked against the bank alert before tickets are issued."],
  ["Guests get QR tickets", "Confirmed buyers get their QR tickets by email, and can find them again any time with Find my tickets."],
  ["Run it from your dashboard", "Track sales live, see your crowd, pause sales, update your flyer, and scan guests in at the door with any phone. Each QR code works once."],
  ["Get paid", "We pay your ticket sales into your chosen account after the event, or as agreed with you."],
];

export default async function Partner() {
  const { data: sample } = await db().from("events").select("slug,title,image_url").eq("published", true)
    .gte("starts_at", new Date().toISOString()).is("image_url", null).order("starts_at").limit(1)
    .maybeSingle<Pick<EventRow, "slug" | "title" | "image_url">>();
  const wa = config.supportWhatsapp();
  return (
    <main>
      <section className="hero band"><div className="wrap" style={{ display: "block" }}>
        <span className="small" style={{ letterSpacing: 2, opacity: 0.85 }}>FOR ORGANISERS</span>
        <h1>List your event on <em style={{ fontWeight: 500 }}>Flenjo</em></h1>
        <p style={{ fontSize: 18, maxWidth: "36em", opacity: 0.9 }}>Concerts, parties, comedy, owambes and rooftop nights. We sell your tickets, check every payment and get guests through the door fast.</p>
        <div className="row"><Link href="/host?new=1" className="btn gold">Create host account</Link><Link href="/host" className="btn ghost" style={{ color: "#fbeeea", borderColor: "rgba(251,238,234,.4)" }}>Host sign in</Link>{wa && <a className="btn ghost" style={{ color: "#fbeeea", borderColor: "rgba(251,238,234,.4)" }} href={`https://wa.me/${wa}?text=${encodeURIComponent("Hi Flenjo, I'd like to sell tickets for my event.")}`}>Chat on WhatsApp</a>}</div>
      </div></section>

      <section className="band"><div className="wrap" style={{ display: "grid", gap: 32, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
        <div style={{ display: "grid", gap: 14 }}>
          <h2 style={{ fontSize: 30 }}>How it works</h2>
          {STEPS.map(([h, p], i) => (
            <div key={h} className="panel" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 14 }}>
              <b style={{ width: 34, height: 34, borderRadius: 34, background: "var(--berry)", color: "#fff", display: "grid", placeItems: "center" }}>{i + 1}</b>
              <div><b>{h}</b><p className="mut" style={{ margin: "4px 0 0" }}>{p}</p></div>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gap: 14 }}>
          <h2 style={{ fontSize: 30 }}>Your event, Flenjo-styled</h2>
          {sample ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/e/${sample.slug}/cover`} alt={`Flenjo cover for ${sample.title}`} width={1080} height={1350} style={{ width: "100%", maxWidth: 420, height: "auto", borderRadius: 16 }} />
          ) : <p className="mut">Every event without a flyer gets a Flenjo cover with its title, date, venue and starting price.</p>}
          <div className="panel">
            <b>What buyers pay</b>
            <p className="mut" style={{ margin: "6px 0 0" }}>Your ticket price, plus a service fee of {config.feePercent()}% + {naira(config.feeFlat())} per ticket that the buyer pays at checkout. Your ticket sales are yours; the service fee is how Flenjo is paid.</p>
            {config.multiEventPercent() > 0 && <p className="mut" style={{ margin: "8px 0 0" }}>Buyers who add another upcoming event to the same payment get {config.multiEventPercent()}% off, so fans of other Flenjo events discover yours.</p>}
          </div>
        </div>
      </div></section>

      <section className="band" id="apply" style={{ background: "var(--soft)", scrollMarginTop: 72 }}><div className="wrap" style={{ maxWidth: 640, display: "block" }}>
        <h2 style={{ fontSize: 30 }}>Questions first?</h2>
        <p className="mut">Ready to go? <Link href="/host?new=1">Create your host account</Link> and request a checkout. Want to talk it through, or need help with a big event? Send us a message and we&apos;ll get back to you, usually within a day.</p>
        <PartnerForm />
        <p className="small mut" style={{ marginTop: 16 }}>By sending this you agree we can contact you about your event. See our <Link href="/privacy">Privacy Policy</Link>.</p>
      </div></section>
    </main>
  );
}
