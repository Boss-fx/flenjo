import "server-only";
import { db, EventRow, TicketRow } from "./db";

/** Checks a ticket in. Accepts the raw code or the full QR URL. With onlyEvent, tickets for other events are refused. */
export async function checkIn(raw: unknown, onlyEvent?: string) {
  const code = String(raw || "").trim().split("/").pop()!.toUpperCase();
  const s = db();
  const { data: t } = await s.from("tickets").select("*").eq("code", code).maybeSingle<TicketRow>();
  if (!t) return { result: "invalid", message: "Not a Flenjo ticket" };
  const { data: e } = await s.from("events").select("title").eq("id", t.event_id).single<Pick<EventRow, "title">>();
  if (onlyEvent && t.event_id !== onlyEvent) return { result: "invalid", message: "Ticket is for another event", event: e?.title, name: t.holder_name, type: t.ticket_type_name };
  if (t.checked_in_at) return { result: "used", message: `Already used at ${new Date(t.checked_in_at).toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos" })}`, name: t.holder_name, type: t.ticket_type_name, event: e?.title };
  const { data: upd } = await s.from("tickets").update({ checked_in_at: new Date().toISOString() }).eq("id", t.id).is("checked_in_at", null).select("id");
  if (!upd?.length) return { result: "used", message: "Already used just now" };
  return { result: "ok", message: "Welcome in", name: t.holder_name, type: t.ticket_type_name, event: e?.title };
}
