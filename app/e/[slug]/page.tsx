import { notFound } from "next/navigation";
import { db, EventRow, HostRow, ListingRow, TicketType } from "@/lib/db";
import { config } from "@/lib/config";
import { when } from "@/lib/util";
import Checkout, { type Extra } from "./Checkout";
import Link from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: e } = await db().from("events").select("title, description, image_url").eq("slug", slug).maybeSingle<Pick<EventRow, "title" | "description" | "image_url">>();
  if (!e) return {};
  const description = e.description.slice(0, 160);
  return {
    title: `${e.title} · Flenjo`, description,
    alternates: { canonical: `/e/${slug}` },
    openGraph: { type: "website", siteName: "Flenjo", url: `/e/${slug}`, title: e.title, description, images: [e.image_url || `/e/${slug}/cover?f=og`] },
    twitter: { card: "summary_large_image", title: e.title, description },
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: e } = await db().from("events").select("*, ticket_types(*)").eq("slug", slug).eq("published", true)
    .maybeSingle<EventRow & { ticket_types: TicketType[] }>();
  if (!e) notFound();
  const tier = (t: TicketType) => ({ id: t.id, name: t.name, price: t.price, left: Math.max(0, t.quantity - t.sold) });
  const types = [...e.ticket_types].sort((a, b) => a.sort - b.sort).map(tier);
  // Other upcoming events a buyer can add to the same payment for the multi-event deal.
  const { data: others } = await db().from("events").select("*, ticket_types(*)").eq("published", true).neq("id", e.id)
    .gte("starts_at", new Date(Date.now() - 6 * 3600e3).toISOString()).order("starts_at").limit(6)
    .returns<(EventRow & { ticket_types: TicketType[] })[]>();
  // The host's name, for events run through a Flenjo host account.
  const { data: listing } = await db().from("listings").select("host_id").eq("event_id", e.id).eq("status", "approved").maybeSingle<Pick<ListingRow, "host_id">>();
  const { data: host } = listing ? await db().from("hosts").select("name, brand").eq("id", listing.host_id).maybeSingle<Pick<HostRow, "name" | "brand">>() : { data: null };
  const extras: Extra[] = (others || []).filter((x) => !x.sales_paused).map((x) => ({ id: x.id, title: x.title, when: `${when(x.starts_at)} · ${x.city}`, types: [...x.ticket_types].sort((a, b) => a.sort - b.sort).map(tier) }))
    .filter((x) => x.types.some((t) => t.left > 0));
  return (
    <main>
      <div style={{ background: "var(--plum)", display: "flex", justifyContent: "center", padding: "24px 16px" }}>
        {/* Organiser's flyer when there is one, otherwise the Flenjo cover (app/e/[slug]/cover). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={e.image_url || `/e/${e.slug}/cover`} alt={`${e.title} ${e.image_url ? "flyer" : "cover"}`} width={1080} height={1350} style={{ maxWidth: "min(520px, 100%)", width: "100%", height: "auto", borderRadius: 16, display: "block" }} />
      </div>
      <section className="band"><div className="wrap" style={{ maxWidth: 760 }}>
        <span className="small mut">{e.category}</span>
        <h1 style={{ fontSize: "clamp(30px,4vw,44px)" }}>{e.title}</h1>
        <p className="mut">{when(e.starts_at)} · {e.venue}, {e.city}</p>
        {host && <p className="small" style={{ marginTop: -6 }}>Hosted by <b>{host.brand || host.name}</b> · tickets sold and checked by Flenjo</p>}
        <p style={{ whiteSpace: "pre-line" }}>{e.description}</p>
        {new Date(e.starts_at).getTime() < Date.now() - 6 * 3600e3 ? (
          <div className="panel" style={{ marginTop: 24 }}>
            <b>This event has ended.</b>
            <p className="mut" style={{ margin: "6px 0 0" }}>Flenjo didn&apos;t sell tickets for this one.{e.source_url && /^https:\/\//.test(e.source_url) && <> Read about it: <a href={e.source_url} target="_blank" rel="noreferrer">original report</a>.</>}</p>
            <Link className="btn" href="/#events" style={{ marginTop: 14 }}>See upcoming events</Link>
          </div>
        ) : e.sales_paused ? (
          <div className="panel" style={{ marginTop: 24 }}><b>Ticket sales are paused.</b><p className="mut" style={{ margin: "6px 0 0" }}>The host has paused sales for now. Check back soon.</p></div>
        ) : (
          <Checkout eventId={e.id} eventName={e.title} types={types} extras={extras} feePercent={config.feePercent()} feeFlat={config.feeFlat()} bundlePercent={config.bundlePercent()} bundleMinQty={config.bundleMinQty()} multiEventPercent={config.multiEventPercent()} maxTickets={config.maxTicketsPerOrder()} />
        )}
      </div></section>
    </main>
  );
}
