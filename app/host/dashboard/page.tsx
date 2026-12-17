import Link from "next/link";
import { redirect } from "next/navigation";
import { db, EventRow, ListingRow, TicketType } from "@/lib/db";
import { currentHost } from "@/lib/hostAuth";
import { maskedAccount } from "@/lib/hosts";
import { when } from "@/lib/util";
import { HostNav } from "../ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "My events · Flenjo for hosts", robots: { index: false } };

export default async function HostDashboard() {
  const host = await currentHost();
  if (!host) redirect("/host");
  const { data: listings } = await db().from("listings").select("*").eq("host_id", host.id).returns<ListingRow[]>();
  const ids = (listings || []).map((l) => l.event_id);
  const { data: events } = ids.length ? await db().from("events").select("*, ticket_types(*)").in("id", ids).order("starts_at", { ascending: false }).returns<(EventRow & { ticket_types: TicketType[] })[]>() : { data: [] };
  const status = (e: EventRow) => {
    const l = listings!.find((x) => x.event_id === e.id)!;
    if (l.status !== "approved") return l.status;
    if (new Date(e.starts_at).getTime() < Date.now() - 6 * 3600e3) return "ended";
    return e.sales_paused ? "paused" : e.published ? "approved" : "hidden";
  };
  const LABEL: Record<string, string> = { pending: "In review", approved: "Selling", paused: "Paused", rejected: "Not approved", ended: "Ended", hidden: "Hidden by Flenjo" };
  return (
    <main className="band"><div className="wrap">
      <HostNav here="/host/dashboard" brand={host.brand || host.name} />
      <h1 style={{ fontSize: 30 }}>Hi {host.name.split(" ")[0]}</h1>
      {!host.payout_number && <div className="panel" style={{ marginBottom: 16 }}><b>Add your payout account.</b> <span className="mut">Tell us where to pay your ticket sales.</span> <Link href="/host/account">Add it now</Link></div>}
      {!events?.length ? (
        <div className="panel" style={{ display: "grid", gap: 10 }}>
          <b style={{ fontSize: 20 }}>Get your first event on Flenjo</b>
          <p className="mut" style={{ margin: 0 }}>Add your event and tickets, choose your payout account, and we&apos;ll set up your checkout page, usually within a day.</p>
          <div><Link className="btn" href="/host/new">Request a checkout</Link></div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {events.map((e) => {
            const st = status(e), l = listings!.find((x) => x.event_id === e.id)!;
            const sold = e.ticket_types.reduce((t, x) => t + x.sold, 0), cap = e.ticket_types.reduce((t, x) => t + x.quantity, 0);
            return (
              <Link key={e.id} href={`/host/events/${e.id}`} className="panel" style={{ display: "grid", gap: 6, textDecoration: "none", color: "inherit" }}>
                <div className="row between"><b style={{ fontSize: 18 }}>{e.title}</b><span className={`pill ${st === "ended" || st === "hidden" ? "expired" : st}`}>{LABEL[st]}</span></div>
                <div className="small mut">{when(e.starts_at)} · {e.venue}, {e.city}</div>
                <div className="small">{sold}/{cap} tickets sold or held · paid to {maskedAccount(l.payout_bank, l.payout_number)}</div>
              </Link>
            );
          })}
        </div>
      )}
    </div></main>
  );
}
