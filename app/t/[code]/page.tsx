import { db, EventRow, TicketRow } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { when } from "@/lib/util";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

/** What a phone camera opens when someone scans a ticket outside the door scanner. */
export default async function TicketCheck({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = db();
  const { data: t } = await s.from("tickets").select("*").eq("code", code.toUpperCase()).maybeSingle<TicketRow>();
  const { data: e } = t ? await s.from("events").select("*").eq("id", t.event_id).single<EventRow>() : { data: null };
  const admin = await isAdmin();
  return (
    <main className="band"><div className="wrap panel" style={{ maxWidth: 480, textAlign: "center" }}>
      {!t || !e ? <h1 style={{ fontSize: 26 }}>Not a valid Flenjo ticket</h1> : (<>
        <h1 style={{ fontSize: 26 }}>{t.checked_in_at ? "Ticket already used" : "Valid Flenjo ticket"}</h1>
        <p>{e.title}<br /><span className="mut">{when(e.starts_at)} · {t.ticket_type_name}</span></p>
        {admin && <p className="small">Holder: {t.holder_name}. Use the <a href="/admin/scan">door scanner</a> to check guests in.</p>}
        {!admin && <p className="small mut">Show this ticket&apos;s QR code at the door.</p>}
      </>)}
    </div></main>
  );
}
