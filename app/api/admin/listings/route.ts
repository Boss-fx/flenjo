import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db, EventRow, HostRow, ListingRow } from "@/lib/db";
import { emailDecision } from "@/lib/hosts";

/** Team decisions on host checkouts: approve (goes live), decline, or record a payout sent to the host. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const s = db();
  const { data: l } = await s.from("listings").select("*").eq("event_id", String(b.id || "")).maybeSingle<ListingRow>();
  if (!l) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (b.action === "payout") {
    const amount = Math.round(Number(b.amount));
    if (!(amount > 0)) return NextResponse.json({ error: "Enter the amount you sent." }, { status: 400 });
    await s.from("listings").update({ paid_out: l.paid_out + amount }).eq("event_id", l.event_id);
    return NextResponse.json({ ok: true });
  }
  if (b.action !== "approve" && b.action !== "reject") return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  const approve = b.action === "approve";
  const { data: upd } = await s.from("listings").update({ status: approve ? "approved" : "rejected", note: String(b.note || "").trim().slice(0, 500), decided_at: new Date().toISOString() })
    .eq("event_id", l.event_id).select("*").single<ListingRow>();
  const { data: e } = await s.from("events").update({ published: approve }).eq("id", l.event_id).select("*").single<EventRow>();
  const { data: h } = await s.from("hosts").select("*").eq("id", l.host_id).single<HostRow>();
  const emailed = upd && e && h ? await emailDecision(h, upd, e) : false;
  return NextResponse.json({ ok: true, emailed });
}
