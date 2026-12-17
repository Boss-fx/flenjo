import { redirect } from "next/navigation";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { db, EventRow, HostRow, ListingRow, TicketType } from "@/lib/db";
import { hostStats } from "@/lib/hosts";
import { naira, when } from "@/lib/util";
import AdminNav from "../AdminNav";
import NewEvent from "./NewEvent";
import Toggle from "./Toggle";
import { PayoutButton, ReviewButtons } from "./HostActions";

export const dynamic = "force-dynamic";

export default async function Events() {
  if (!(await isAdmin())) redirect("/admin/login");
  const { data: events } = await db().from("events").select("*, ticket_types(*)").order("starts_at", { ascending: false }).returns<(EventRow & { ticket_types: TicketType[] })[]>();
  const { data: listings } = await db().from("listings").select("*").returns<ListingRow[]>();
  const hostIds = [...new Set((listings || []).map((l) => l.host_id))];
  const { data: hosts } = hostIds.length ? await db().from("hosts").select("*").in("id", hostIds).returns<HostRow[]>() : { data: [] as HostRow[] };
  const hostOf = (eventId: string) => { const l = listings?.find((x) => x.event_id === eventId); return l ? { l, h: hosts?.find((x) => x.id === l.host_id) } : null; };
  const pending = (events || []).filter((e) => hostOf(e.id)?.l.status === "pending");
  const due = new Map<string, number>();
  for (const e of events || []) { const x = hostOf(e.id); if (x?.l.status === "approved") due.set(e.id, (await hostStats(e)).revenue - x.l.paid_out); }
  return (
    <main className="band"><div className="wrap">
      <AdminNav here="/admin/events" />
      {pending.length > 0 && (<>
        <h1 style={{ fontSize: 30, marginBottom: 6 }}>Checkout requests ({pending.length})</h1>
        <p className="mut">Hosts asking to sell on Flenjo. Check the host and event are real before approving: call or WhatsApp them, and look up their past events.</p>
        <div style={{ display: "grid", gap: 12, marginBottom: 32 }}>
          {pending.map((e) => { const { l, h } = hostOf(e.id)!; return (
            <div className="panel" key={e.id} style={{ display: "grid", gap: 6 }}>
              <div className="row between"><b style={{ fontSize: 18 }}>{e.title}</b><span className="pill pending">In review</span></div>
              <div className="small mut">{when(e.starts_at)} · {e.venue}, {e.city} · {e.category}</div>
              <div className="small"><b>Host:</b> {h?.name}{h?.brand ? ` (${h.brand})` : ""} · {h?.phone} · {h?.email}</div>
              <div className="small"><b>Pay sales to:</b> {l.payout_name} · {l.payout_bank} {l.payout_number}</div>
              <div className="small"><b>Tickets:</b> {e.ticket_types.map((t) => `${t.name} ${naira(t.price)} × ${t.quantity}`).join(" · ")}</div>
              {e.description && <div className="small mut" style={{ whiteSpace: "pre-line" }}>{e.description.slice(0, 400)}</div>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {e.image_url && <a href={e.image_url} target="_blank" rel="noreferrer"><img src={e.image_url} alt="Flyer" style={{ maxWidth: 160, borderRadius: 8 }} /></a>}
              <ReviewButtons id={e.id} />
            </div>); })}
        </div>
      </>)}
      <h1 style={{ fontSize: 30, marginBottom: 16 }}>Events</h1>
      <div style={{ display: "grid", gap: 12, marginBottom: 32 }}>
        {events?.map((e) => (
          <div className="panel" key={e.id}>
            <div className="row between"><div><b style={{ fontSize: 18 }}>{e.title}</b><div className="small mut">{when(e.starts_at)} · {e.venue}, {e.city}</div></div>
              <div className="row"><Link className="btn ghost" href={`/e/${e.slug}`}>View page</Link><Toggle id={e.id} published={e.published} /></div></div>
            {e.published && <div className="small" style={{ marginTop: 8 }}>Flenjo cover: <a href={`/e/${e.slug}/cover`} target="_blank" rel="noreferrer">flyer size (1080×1350)</a> · <a href={`/e/${e.slug}/cover?f=og`} target="_blank" rel="noreferrer">share size (1200×630)</a>{e.image_url ? " · the page shows the organiser's flyer" : ""}</div>}
            {hostOf(e.id) && (() => { const { l, h } = hostOf(e.id)!; return (
              <div className="small row between" style={{ marginTop: 8 }}>
                <span><b>Host:</b> {h?.brand || h?.name} · {h?.phone} · pays to {l.payout_name}, {l.payout_bank} {l.payout_number} · <span className={`pill ${l.status}`}>{l.status}</span>
                  {due.has(e.id) && <> · due to host <b>{naira(Math.max(0, due.get(e.id)!))}</b> (paid {naira(l.paid_out)})</>}</span>
                {due.has(e.id) && <PayoutButton id={e.id} due={Math.max(0, due.get(e.id)!)} />}
              </div>); })()}
            <div className="small" style={{ marginTop: 8 }}>{e.ticket_types.map((t) => `${t.name} ${naira(t.price)}: ${t.sold}/${t.quantity} sold or held`).join(" · ")}</div>
          </div>
        ))}
      </div>
      <NewEvent />
    </div></main>
  );
}
