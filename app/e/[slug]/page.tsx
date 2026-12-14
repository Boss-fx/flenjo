import { notFound } from "next/navigation";
import { db, EventRow, TicketType } from "@/lib/db";
import { config } from "@/lib/config";
import { when } from "@/lib/util";
import { artBg } from "../../art";
import Checkout from "./Checkout";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: e } = await db().from("events").select("title, description, image_url").eq("slug", slug).maybeSingle<Pick<EventRow, "title" | "description" | "image_url">>();
  if (!e) return {};
  return { title: `${e.title} · Flenjo`, description: e.description.slice(0, 160), openGraph: { title: e.title, description: e.description.slice(0, 160), images: e.image_url ? [e.image_url] : [] } };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: e } = await db().from("events").select("*, ticket_types(*)").eq("slug", slug).eq("published", true)
    .maybeSingle<EventRow & { ticket_types: TicketType[] }>();
  if (!e) notFound();
  const types = [...e.ticket_types].sort((a, b) => a.sort - b.sort)
    .map((t) => ({ id: t.id, name: t.name, price: t.price, left: Math.max(0, t.quantity - t.sold) }));
  return (
    <main>
      {e.image_url ? (
        <div style={{ background: "var(--plum)", display: "flex", justifyContent: "center", padding: "24px 16px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={e.image_url} alt={`${e.title} flyer`} style={{ maxWidth: "min(520px, 100%)", width: "100%", borderRadius: 16, display: "block" }} />
        </div>
      ) : <div style={{ height: 220, background: artBg(e.category, e.slug) }} />}
      <section className="band"><div className="wrap" style={{ maxWidth: 760 }}>
        <span className="small mut">{e.category}</span>
        <h1 style={{ fontSize: "clamp(30px,4vw,44px)" }}>{e.title}</h1>
        <p className="mut">{when(e.starts_at)} · {e.venue}, {e.city}</p>
        <p style={{ whiteSpace: "pre-line" }}>{e.description}</p>
        <Checkout eventId={e.id} types={types} feePercent={config.feePercent()} feeFlat={config.feeFlat()} />
      </div></section>
    </main>
  );
}
