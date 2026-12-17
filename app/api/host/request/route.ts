import { NextResponse } from "next/server";
import { db, EventRow, ListingRow } from "@/lib/db";
import { randomCode, slugify } from "@/lib/util";
import { uploadFlyer } from "@/lib/flyers";
import { currentHost } from "@/lib/hostAuth";
import { emailRequested, payoutFrom } from "@/lib/hosts";
import { CATEGORIES } from "@/lib/categories";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const str = (f: FormData, k: string, max = 200) => String(f.get(k) || "").trim().slice(0, max);

/** A signed-in host requests a checkout. The event stays hidden until the Flenjo team approves it. */
export async function POST(req: Request) {
  const host = await currentHost();
  if (!host) return bad("Please sign in again.", 401);
  const f = await req.formData().catch(() => null);
  if (!f) return bad("Invalid request.");
  const title = str(f, "title", 120), venue = str(f, "venue", 120), city = str(f, "city", 60), description = str(f, "description", 3000);
  const startsAt = new Date(`${str(f, "date", 10)}T${str(f, "time", 5) || "19:00"}:00+01:00`);
  if (!title || !venue || !city) return bad("Please add the event name, venue and city.");
  if (isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now() + 3600e3) return bad("Please choose a date and time in the future.");
  if (startsAt.getTime() > Date.now() + 400 * 864e5) return bad("We can list events up to a year ahead.");
  let raw: unknown = [];
  try { raw = JSON.parse(String(f.get("tiers") || "[]")); } catch { /* checked below */ }
  const tiers = (Array.isArray(raw) ? raw : []).slice(0, 8)
    .map((t: { name?: unknown; price?: unknown; quantity?: unknown }) => ({ name: String(t.name || "").trim().slice(0, 40), price: Math.round(Number(t.price)), quantity: Math.round(Number(t.quantity)) }))
    .filter((t) => t.name);
  if (!tiers.length || tiers.some((t) => !(t.price >= 0 && t.price <= 5_000_000 && t.quantity >= 1 && t.quantity <= 20_000)))
    return bad("Add at least one ticket type with a name, a price (₦0 to ₦5,000,000) and a quantity (1 to 20,000).");
  const p = payoutFrom(f);
  if (!p.ok) return bad(p.error);
  if (f.get("agree") !== "on") return bad("Please agree to the host terms.");

  const s = db();
  const { count } = await s.from("listings").select("event_id", { count: "exact", head: true }).eq("host_id", host.id).eq("status", "pending");
  if ((count || 0) >= 3) return bad("You already have 3 events waiting for review. We'll be in touch soon.", 429);

  const slug = `${slugify(title)}-${randomCode(4).toLowerCase()}`;
  const flyer = await uploadFlyer(f.get("flyer"), slug);
  if (flyer.error) return bad(flyer.error);
  const category = CATEGORIES.includes(str(f, "category")) ? str(f, "category") : "Music";
  const { data: ev, error } = await s.from("events").insert({ slug, title, venue, city, description, category, starts_at: startsAt.toISOString(), image_url: flyer.url, published: false })
    .select("*").single<EventRow>();
  if (error || !ev) return bad("Could not save your event. Please try again.", 500);
  const { error: e2 } = await s.from("ticket_types").insert(tiers.map((t, i) => ({ ...t, event_id: ev.id, sort: i })));
  const { data: listing, error: e3 } = e2 ? { data: null, error: e2 } : await s.from("listings")
    .insert({ event_id: ev.id, host_id: host.id, payout_bank: p.bank, payout_name: p.name, payout_number: p.number }).select("*").single<ListingRow>();
  if (e3 || !listing) { await s.from("events").delete().eq("id", ev.id); return bad("Could not save your event. Please try again.", 500); }
  // First request also becomes the host's default payout account.
  if (!host.payout_number || f.get("save_default") === "on") await s.from("hosts").update({ payout_bank: p.bank, payout_name: p.name, payout_number: p.number }).eq("id", host.id);
  await emailRequested(host, listing, ev, tiers);
  return NextResponse.json({ ok: true, id: ev.id });
}
