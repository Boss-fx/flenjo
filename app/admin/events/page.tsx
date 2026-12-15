import { redirect } from "next/navigation";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { db, EventRow, TicketType } from "@/lib/db";
import { naira, when } from "@/lib/util";
import AdminNav from "../AdminNav";
import NewEvent from "./NewEvent";
import Toggle from "./Toggle";

export const dynamic = "force-dynamic";

export default async function Events() {
  if (!(await isAdmin())) redirect("/admin/login");
  const { data: events } = await db().from("events").select("*, ticket_types(*)").order("starts_at", { ascending: false }).returns<(EventRow & { ticket_types: TicketType[] })[]>();
  return (
    <main className="band"><div className="wrap">
      <AdminNav here="/admin/events" />
      <h1 style={{ fontSize: 30, marginBottom: 16 }}>Events</h1>
      <div style={{ display: "grid", gap: 12, marginBottom: 32 }}>
        {events?.map((e) => (
          <div className="panel" key={e.id}>
            <div className="row between"><div><b style={{ fontSize: 18 }}>{e.title}</b><div className="small mut">{when(e.starts_at)} · {e.venue}, {e.city}</div></div>
              <div className="row"><Link className="btn ghost" href={`/e/${e.slug}`}>View page</Link><Toggle id={e.id} published={e.published} /></div></div>
            {e.published && <div className="small" style={{ marginTop: 8 }}>Flenjo cover: <a href={`/e/${e.slug}/cover`} target="_blank" rel="noreferrer">flyer size (1080×1350)</a> · <a href={`/e/${e.slug}/cover?f=og`} target="_blank" rel="noreferrer">share size (1200×630)</a>{e.image_url ? " · the page shows the organiser's flyer" : ""}</div>}
            <div className="small" style={{ marginTop: 8 }}>{e.ticket_types.map((t) => `${t.name} ${naira(t.price)}: ${t.sold}/${t.quantity} sold or held`).join(" · ")}</div>
          </div>
        ))}
      </div>
      <NewEvent />
    </div></main>
  );
}
