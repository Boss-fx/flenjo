import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db, EventRow, TicketRow } from "@/lib/db";

/** Checks a ticket in. Accepts the raw code or the full QR URL. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  const { code: raw } = await req.json().catch(() => ({}));
  const code = String(raw || "").trim().split("/").pop()!.toUpperCase();
  const s = db();
  const { data: t } = await s.from("tickets").select("*").eq("code", code).maybeSingle<TicketRow>();
  if (!t) return NextResponse.json({ result: "invalid", message: "Not a Flenjo ticket" });
  const { data: e } = await s.from("events").select("title").eq("id", t.event_id).single<Pick<EventRow, "title">>();
  if (t.checked_in_at) return NextResponse.json({ result: "used", message: `Already used at ${new Date(t.checked_in_at).toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos" })}`, name: t.holder_name, type: t.ticket_type_name, event: e?.title });
  const { data: upd } = await s.from("tickets").update({ checked_in_at: new Date().toISOString() }).eq("id", t.id).is("checked_in_at", null).select("id");
  if (!upd?.length) return NextResponse.json({ result: "used", message: "Already used just now" });
  return NextResponse.json({ result: "ok", message: "Welcome in", name: t.holder_name, type: t.ticket_type_name, event: e?.title });
}
