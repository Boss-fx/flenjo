import Link from "next/link";
import { db, EventRow, TicketType } from "@/lib/db";
import { naira, when } from "@/lib/util";
import { artBg } from "./art";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { data: events, error } = await db().from("events").select("*, ticket_types(*)").eq("published", true)
    .gte("starts_at", new Date(Date.now() - 6 * 3600e3).toISOString()).order("starts_at")
    .returns<(EventRow & { ticket_types: TicketType[] })[]>();
  if (error) console.error("home: events query failed:", error.message);
  const { data: past } = await db().from("events").select("*").eq("published", true)
    .lt("starts_at", new Date(Date.now() - 6 * 3600e3).toISOString()).order("starts_at", { ascending: false }).limit(12)
    .returns<EventRow[]>();
  return (
    <main>
      <section className="hero band"><div className="wrap">
        <h1>Tickets to the <em style={{ fontWeight: 500 }}>soft life</em></h1>
        <p style={{ fontSize: 18, maxWidth: "34em", opacity: 0.9 }}>Concerts, comedy, owambes and rooftop nights. Book in seconds, pay by bank transfer, and get your QR ticket by email and WhatsApp.</p>
        <Link href="#events" className="btn gold">See what&apos;s on</Link>
      </div></section>
      <section className="band" id="events"><div className="wrap">
        <h2 style={{ fontSize: 34, marginBottom: 20 }}>Happening soon</h2>
        {!events?.length ? <p className="mut">No events yet. Check back soon.</p> : (
          <div className="grid">
            {events.map((e) => {
              const left = e.ticket_types.reduce((a, t) => a + Math.max(0, t.quantity - t.sold), 0);
              const prices = e.ticket_types.filter((t) => t.quantity > t.sold).map((t) => t.price);
              return (
                <Link key={e.id} href={`/e/${e.slug}`} className="card">
                  {e.image_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={e.image_url} alt={`${e.title} flyer`} style={{ width: "100%", aspectRatio: "4 / 5", objectFit: "cover", display: "block" }} />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={`/e/${e.slug}/cover`} alt={`${e.title} cover`} loading="lazy" style={{ width: "100%", aspectRatio: "4 / 5", objectFit: "cover", display: "block" }} />}
                  <div className="body">
                    <span className="small mut">{when(e.starts_at)}</span>
                    <h3 style={{ fontSize: 20 }}>{e.title}</h3>
                    <span className="small mut">{e.venue}, {e.city}</span>
                    <b style={{ marginTop: 6 }}>{left === 0 ? "Sold out" : prices.length ? "From " + naira(Math.min(...prices)) : ""}</b>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div></section>
      {!!past?.length && (
        <section className="band" style={{ background: "var(--soft)" }}><div className="wrap">
          <h2 style={{ fontSize: 30 }}>Recently in Nigeria</h2>
          <p className="mut" style={{ margin: "6px 0 20px", maxWidth: "46em" }}>Big nights from Nigeria&apos;s live scene. These events have ended and Flenjo didn&apos;t sell tickets for them; each one links to the original report.</p>
          <div className="grid">
            {past.map((e) => (
              <Link key={e.id} href={`/e/${e.slug}`} className="card" style={{ opacity: 0.92 }}>
                {e.image_url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={e.image_url} alt={`${e.title} flyer`} style={{ width: "100%", aspectRatio: "4 / 5", objectFit: "cover", display: "block", filter: "grayscale(.15)" }} />
                  : <div className="art" style={{ background: artBg(e.category, e.slug) }}>{e.category.toUpperCase()}</div>}
                <div className="body">
                  <span className="small mut">{when(e.starts_at)} · Ended</span>
                  <h3 style={{ fontSize: 19 }}>{e.title}</h3>
                  <span className="small mut">{e.venue}, {e.city}</span>
                </div>
              </Link>
            ))}
          </div>
        </div></section>
      )}
    </main>
  );
}
