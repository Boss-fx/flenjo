import { redirect } from "next/navigation";
import { db, EventRow, OrderRow, expireStale } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { naira, when } from "@/lib/util";
import AdminNav from "./AdminNav";
import Decide from "./Decide";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!(await isAdmin())) redirect("/admin/login");
  await expireStale();
  const s = db();
  const { data: orders } = await s.from("orders").select("*").in("status", ["paid_claimed", "awaiting_payment"])
    .order("claimed_at", { ascending: true, nullsFirst: false }).order("created_at").returns<OrderRow[]>();
  const { data: recent } = await s.from("orders").select("*").in("status", ["confirmed", "rejected"]).order("decided_at", { ascending: false }).limit(15).returns<OrderRow[]>();
  const ids = [...new Set([...(orders || []), ...(recent || [])].flatMap((o) => [o.event_id, ...o.items.map((i) => i.event_id).filter((x): x is string => !!x)]))];
  const { data: events } = ids.length ? await s.from("events").select("id,title").in("id", ids).returns<Pick<EventRow, "id" | "title">[]>() : { data: [] };
  const title = (id: string) => events?.find((e) => e.id === id)?.title || "";
  const receipts: Record<string, string> = {};
  for (const o of orders || []) if (o.receipt_path) {
    const { data } = await s.storage.from("receipts").createSignedUrl(o.receipt_path, 600);
    if (data) receipts[o.ref] = data.signedUrl;
  }
  return (
    <main className="band"><div className="wrap">
      <AdminNav here="/admin" />
      <h1 style={{ fontSize: 30 }}>Bank transfers to confirm</h1>
      <p className="mut">Check each against your actual bank alert or statement, never the screenshot alone. Match the amount and the reference in the narration.</p>
      {!orders?.length && <p className="panel">Nothing waiting. New orders appear here; refresh to check.</p>}
      <div style={{ display: "grid", gap: 12 }}>
        {orders?.map((o) => (
          <div key={o.ref} className="panel" style={{ display: "grid", gap: 6 }}>
            <div className="row between">
              <div><b style={{ fontSize: 18 }}>{naira(o.total)}</b> · ref <b style={{ fontFamily: "monospace" }}>{o.ref}</b></div>
              <span className={`pill ${o.status}`}>{o.status === "paid_claimed" ? "Buyer says paid" : "Not marked paid yet"}</span>
            </div>
            <div>{o.buyer_name} · {o.phone} · {o.email}</div>
            <div className="small mut">{o.items.map((i) => `${i.qty} × ${i.name} (${title(i.event_id || o.event_id)})`).join(", ")} · ordered {when(o.created_at)}</div>
            <div className="row">
              {receipts[o.ref] ? <a className="btn ghost" href={receipts[o.ref]} target="_blank" rel="noreferrer">View receipt</a> : <span className="small mut">No receipt uploaded</span>}
              <Decide refCode={o.ref} phone={o.phone} name={o.buyer_name} />
            </div>
          </div>
        ))}
      </div>
      <h2 style={{ fontSize: 22, margin: "32px 0 10px" }}>Recently handled</h2>
      <div className="panel" style={{ display: "grid", gap: 6 }}>
        {!recent?.length ? <span className="mut">None yet.</span> : recent.map((o) => (
          <div key={o.ref} className="row between small"><span><b style={{ fontFamily: "monospace" }}>{o.ref}</b> · {o.buyer_name} · {[...new Set(o.items.map((i) => title(i.event_id || o.event_id)))].join(" + ")}</span><span>{naira(o.total)} <span className={`pill ${o.status}`}>{o.status}</span></span></div>
        ))}
      </div>
    </div></main>
  );
}
