import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentHost } from "@/lib/hostAuth";
import { hostEvent, hostStats, maskedAccount } from "@/lib/hosts";
import { expireStale } from "@/lib/db";
import { config } from "@/lib/config";
import { naira, when } from "@/lib/util";
import { CATEGORIES } from "@/lib/categories";
import { CopyLink, EditEvent, HostNav, PauseButton } from "../../ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Event · Flenjo for hosts", robots: { index: false } };

const ORDER: Record<string, string> = { awaiting_payment: "Awaiting transfer", paid_claimed: "Paid, being checked", confirmed: "Confirmed", rejected: "Payment not found", expired: "Expired" };

export default async function HostEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const host = await currentHost();
  const { id } = await params;
  if (!host) redirect(`/host`);
  const mine = await hostEvent(host, id);
  if (!mine) notFound();
  await expireStale();
  const { event: e, listing: l } = mine;
  const st = await hostStats(e);
  const { new: fresh } = await searchParams;
  const link = `${config.siteUrl()}/e/${e.slug}`;
  const live = l.status === "approved" && e.published;
  const ended = new Date(e.starts_at).getTime() < Date.now() - 6 * 3600e3;
  const due = Math.max(0, st.revenue - l.paid_out);
  const wa = `https://wa.me/?text=${encodeURIComponent(`Tickets for ${e.title} are on Flenjo 🎟️ ${link}`)}`;

  return (
    <main className="band"><div className="wrap" style={{ display: "grid", gap: 18 }}>
      <HostNav here="" brand={host.brand || host.name} />
      {fresh && <div className="panel" style={{ background: "var(--soft)", borderColor: "var(--gold)" }}><b>Request sent!</b> We&apos;ve emailed you a copy. We&apos;ll review it, usually within a day, and email you the moment your checkout is live.</div>}
      <div>
        <div className="row" style={{ gap: 10 }}>
          <span className={`pill ${l.status === "approved" ? (e.sales_paused ? "paused" : live ? "approved" : "expired") : l.status}`}>
            {l.status === "pending" ? "In review" : l.status === "rejected" ? "Not approved" : ended ? "Ended" : !e.published ? "Hidden by Flenjo" : e.sales_paused ? "Sales paused" : "Selling"}</span>
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,40px)", margin: "8px 0 4px" }}>{e.title}</h1>
        <p className="mut" style={{ margin: 0 }}>{when(e.starts_at)} · {e.venue}, {e.city}</p>
      </div>

      {l.status === "rejected" && <div className="panel"><b>We couldn&apos;t approve this event.</b>{l.note && <p style={{ margin: "6px 0 0" }}>{l.note}</p>}<p className="mut" style={{ margin: "6px 0 0" }}>Reply to our email or message us and we&apos;ll help you get it right.</p></div>}
      {l.status === "pending" && <div className="panel"><b>We&apos;re reviewing your event.</b><p className="mut" style={{ margin: "6px 0 0" }}>Your checkout link is ready below and starts selling as soon as we approve it. Meanwhile you can change anything about your event below.</p></div>}

      <div className="panel" style={{ display: "grid", gap: 10 }}>
        <b>Your checkout link</b>
        <code style={{ wordBreak: "break-all", fontSize: 15 }}>{link}</code>
        <div className="row">
          <CopyLink url={link} />
          <a className="btn ghost" href="#edit">Edit event</a>
          {live && <a className="btn ghost" href={wa} target="_blank" rel="noreferrer">Share on WhatsApp</a>}
          {live && <a className="btn ghost" href={link} target="_blank" rel="noreferrer">Open checkout page</a>}
          {live && !ended && <PauseButton id={e.id} paused={!!e.sales_paused} />}
        </div>
        {live && <div className="small">Flenjo cover for your posts: <a href={`/e/${e.slug}/cover`} target="_blank" rel="noreferrer">flyer size</a> · <a href={`/e/${e.slug}/cover?f=og`} target="_blank" rel="noreferrer">wide size</a></div>}
      </div>

      <div className="stats">
        <div className="stat"><span className="small mut">Tickets sold</span><b>{st.confirmedTickets}</b><span className="small mut">of {st.types.reduce((t, x) => t + x.quantity, 0)}</span></div>
        <div className="stat"><span className="small mut">Ticket sales</span><b>{naira(st.revenue)}</b><span className="small mut">confirmed, after deals</span></div>
        <div className="stat"><span className="small mut">Orders in progress</span><b>{st.pendingOrders}</b><span className="small mut">waiting for payment check</span></div>
        <div className="stat"><span className="small mut">Checked in</span><b>{st.checkedIn}</b><span className="small mut">of {st.crowd.length} tickets</span></div>
      </div>

      <div className="panel" style={{ display: "grid", gap: 6 }}>
        <b>Your payout</b>
        <div className="row between"><span className="mut">Paid to</span><span>{l.payout_name} · {maskedAccount(l.payout_bank, l.payout_number)}</span></div>
        <div className="row between"><span className="mut">Ticket sales so far</span><span>{naira(st.revenue)}</span></div>
        <div className="row between"><span className="mut">Already paid to you</span><span>{naira(l.paid_out)}</span></div>
        <div className="row between" style={{ fontSize: 18 }}><b>Due to you</b><b>{naira(due)}</b></div>
        <p className="small mut" style={{ margin: 0 }}>Buyers pay Flenjo and we confirm every transfer against our bank alerts. We pay your ticket sales into this account after the event, or as agreed with you. Need a different account for this event? Message us before the event.</p>
      </div>

      <div className="panel">
        <b>Tickets</b>
        <table className="tbl" style={{ marginTop: 8 }}><thead><tr><th>Type</th><th>Price</th><th>Sold</th><th>Held</th><th>Left</th></tr></thead>
          <tbody>{st.types.map((t) => <tr key={t.id}><td>{t.name}</td><td>{naira(t.price)}</td><td>{t.confirmed}</td><td>{t.held}</td><td>{t.left}</td></tr>)}</tbody></table>
        <p className="small mut" style={{ margin: "8px 0 0" }}>Held: buyers are transferring or we&apos;re checking their payment. Unpaid holds go back on sale after {config.holdMinutes()} minutes.</p>
      </div>

      <div className="panel">
        <div className="row between"><b>Your crowd ({st.crowd.length})</b>
          <div className="row">{st.crowd.length > 0 && <a className="btn ghost" href={`/host/events/${e.id}/crowd.csv`}>Download list</a>}<Link className="btn" href={`/host/events/${e.id}/scan`}>Door scanner</Link></div></div>
        {!st.crowd.length ? <p className="mut" style={{ margin: "8px 0 0" }}>Confirmed guests appear here.</p> : (
          <table className="tbl" style={{ marginTop: 8 }}><thead><tr><th>Name</th><th>Ticket</th><th>Code</th><th>Door</th></tr></thead>
            <tbody>{st.crowd.map((c, i) => <tr key={i}><td>{c.name}</td><td>{c.type}</td><td style={{ fontFamily: "monospace" }}>{c.code}</td><td>{c.checkedIn ? `In ${new Date(c.checkedIn).toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit" })}` : "Not yet"}</td></tr>)}</tbody></table>
        )}
      </div>

      <div className="panel">
        <b>Orders</b>
        {!st.orders.length ? <p className="mut" style={{ margin: "8px 0 0" }}>No orders yet.</p> : (
          <table className="tbl" style={{ marginTop: 8 }}><thead><tr><th>Order</th><th>Buyer</th><th>Tickets</th><th>Sales</th><th>Status</th><th>When</th></tr></thead>
            <tbody>{st.orders.map((o) => <tr key={o.ref}><td style={{ fontFamily: "monospace" }}>{o.ref}</td><td>{o.who}</td><td>{o.qty}</td><td>{naira(o.amount)}</td><td><span className={`pill ${o.status}`}>{ORDER[o.status]}</span></td><td>{when(o.at)}</td></tr>)}</tbody></table>
        )}
      </div>

      <EditEvent categories={CATEGORIES} ev={{
        id: e.id, title: e.title, venue: e.venue, city: e.city, category: e.category, description: e.description, hasFlyer: !!e.image_url, live,
        // Lagos is UTC+1 all year, so shifting by an hour gives the local date and time.
        date: new Date(new Date(e.starts_at).getTime() + 3600e3).toISOString().slice(0, 10), time: new Date(new Date(e.starts_at).getTime() + 3600e3).toISOString().slice(11, 16),
        tiers: [...e.ticket_types].sort((a, b) => a.sort - b.sort).map((t) => ({ id: t.id, name: t.name, price: t.price, quantity: t.quantity, sold: t.sold })),
      }} />
    </div></main>
  );
}
