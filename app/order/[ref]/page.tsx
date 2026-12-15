import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db, EventRow, OrderRow, TicketRow, expireStale } from "@/lib/db";
import { config } from "@/lib/config";
import { naira, when } from "@/lib/util";
import PayPanel from "./PayPanel";
import AutoRefresh from "./AutoRefresh";
import TrackPurchase from "./TrackPurchase";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

const LABEL: Record<OrderRow["status"], string> = {
  awaiting_payment: "Waiting for your transfer", paid_claimed: "Checking your payment",
  confirmed: "Confirmed", rejected: "Payment not found", expired: "Expired",
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> }) {
  const { ref } = await params; const { t } = await searchParams;
  await expireStale();
  const s = db();
  const { data: o } = await s.from("orders").select("*").eq("ref", ref).maybeSingle<OrderRow>();
  if (!o || o.view_token !== t) notFound();
  const eventIds = [...new Set([o.event_id, ...o.items.map((i) => i.event_id).filter((x): x is string => !!x)])];
  const { data: evs } = await s.from("events").select("*").in("id", eventIds).returns<EventRow[]>();
  const all = (evs || []).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const e = all.find((x) => x.id === o.event_id) || all[0];
  const multi = all.length > 1;
  const evTitle = (id?: string) => all.find((x) => x.id === (id || o.event_id))?.title || "Event";
  const { data: tickets } = o.status === "confirmed" ? await s.from("tickets").select("*").eq("order_id", o.id).returns<TicketRow[]>() : { data: [] as TicketRow[] };
  const qrs = await Promise.all((tickets || []).map((x) => QRCode.toDataURL(`${config.siteUrl()}/t/${x.code}`, { width: 440, margin: 1 })));
  const open = o.status === "awaiting_payment" || o.status === "paid_claimed";
  const bundleOff = o.items.reduce((a, i) => a + i.price * i.qty, 0) - o.subtotal;
  const holdEnds = new Date(new Date(o.created_at).getTime() + config.holdMinutes() * 60e3).toISOString();

  return (
    <main className="band"><div className="wrap" style={{ maxWidth: 640, display: "grid", gap: 16 }}>
      {open && <AutoRefresh seconds={20} />}
      {o.status === "confirmed" && <TrackPurchase refCode={o.ref} value={o.total} items={o.items.map((i) => ({ item_name: `${evTitle(i.event_id)} · ${i.name}`, price: i.price, quantity: i.qty }))} />}
      <div><span className={`pill ${o.status}`}>{LABEL[o.status]}</span></div>
      {multi ? (<>
        <h1 style={{ fontSize: 32 }}>Your Flenjo bundle: {all.length} events</h1>
        <div style={{ display: "grid", gap: 4 }}>{all.map((x) => <p key={x.id} className="mut" style={{ margin: 0 }}><b style={{ color: "var(--ink)" }}>{x.title}</b> · {when(x.starts_at)} · {x.venue}, {x.city}</p>)}</div>
      </>) : (<>
        <h1 style={{ fontSize: 32 }}>{e?.title}</h1>
        <p className="mut" style={{ margin: 0 }}>{e && when(e.starts_at)} · {e?.venue}, {e?.city}</p>
      </>)}
      <div className="panel">
        {o.items.map((i) => <div key={i.ticket_type_id} className="row between"><span>{i.qty} × {i.name}{multi && <span className="mut"> · {evTitle(i.event_id)}</span>}</span><span>{naira(i.price * i.qty)}</span></div>)}
        {bundleOff > 0 && <div className="row between" style={{ color: "var(--ok)" }}><span>{multi ? "Multi-event discount" : "Bundle discount"}</span><span>−{naira(bundleOff)}</span></div>}
        <div className="row between mut"><span>Service fee</span><span>{naira(o.fee)}</span></div>
        <div className="row between" style={{ fontSize: 20, marginTop: 6 }}><b>Total</b><b>{naira(o.total)}</b></div>
        <div className="small mut" style={{ marginTop: 6 }}>Order {o.ref} · {o.email}</div>
      </div>

      {open && <PayPanel refCode={o.ref} token={o.view_token} total={o.total} bank={config.bank()} claimed={o.status === "paid_claimed"} hasReceipt={!!o.receipt_path} holdEnds={holdEnds} />}

      {o.status === "confirmed" && (<>
        <h2 style={{ fontSize: 26 }}>Your tickets</h2>
        <p className="mut" style={{ margin: 0 }}>We&apos;ve also emailed them to {o.email}. Screenshot or save this page; each code admits one person once.</p>
        <div className="grid">{(tickets || []).map((x, i) => (
          <div className="pass" key={x.id}>
            <b>{x.ticket_type_name}</b>
            {multi && <span className="small">{evTitle(x.event_id)}</span>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrs[i]} alt={`QR code for ticket ${x.code}`} />
            <span style={{ fontFamily: "monospace", letterSpacing: 2 }}>{x.code}</span>
            <span className="small">{x.checked_in_at ? "Checked in" : x.holder_name}</span>
          </div>))}
        </div>
      </>)}
      {o.status === "rejected" && <div className="panel"><b>We couldn&apos;t find your payment.</b><p className="mut">If you did transfer, reply to us with your bank receipt and order reference {o.ref}{config.supportWhatsapp() && <> on WhatsApp: <a href={`https://wa.me/${config.supportWhatsapp()}?text=${encodeURIComponent("Hi Flenjo, about order " + o.ref)}`}>chat with us</a></>}.</p></div>}
      {o.status === "expired" && <div className="panel"><b>This order expired</b> because no payment was confirmed in time, so the tickets were released. If you already paid, contact us with your receipt and reference {o.ref}.</div>}
    </div></main>
  );
}
