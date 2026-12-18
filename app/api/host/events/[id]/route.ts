import { NextResponse } from "next/server";
import { db, EventRow, TicketType } from "@/lib/db";
import { currentHost } from "@/lib/hostAuth";
import { emailEventChanged, hostEvent } from "@/lib/hosts";
import { uploadFlyer } from "@/lib/flyers";
import { CATEGORIES } from "@/lib/categories";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const str = (f: FormData, k: string, max = 200) => String(f.get(k) || "").trim().slice(0, max);
type TierIn = { id?: string; name: string; price: number; quantity: number };

/**
 * Host controls for one event. Hosts run their own event: details, flyer, tickets and prices,
 * pause/resume. Only approving the event and handling payments stay with the Flenjo team.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await currentHost();
  if (!host) return bad("Please sign in again.", 401);
  const { id } = await params;
  const mine = await hostEvent(host, id);
  if (!mine) return bad("Event not found.", 404);
  const f = await req.formData().catch(() => null);
  if (!f) return bad("Invalid request.");
  const s = db();
  const before = mine.event;
  const action = str(f, "action");

  if (action === "pause" || action === "resume") {
    await s.from("events").update({ sales_paused: action === "pause" }).eq("id", id);
    return NextResponse.json({ ok: true });
  }
  if (action !== "edit") return bad("Unknown action.");

  // ── Event details ──
  const title = str(f, "title", 120), venue = str(f, "venue", 120), city = str(f, "city", 60);
  if (!title || !venue || !city) return bad("Please add the event name, venue and city.");
  const startsAt = new Date(`${str(f, "date", 10)}T${str(f, "time", 5) || "19:00"}:00+01:00`);
  if (isNaN(startsAt.getTime())) return bad("Please choose a valid date and time.");
  const moved = startsAt.getTime() !== new Date(before.starts_at).getTime();
  if (moved && startsAt.getTime() < Date.now() + 3600e3) return bad("Please choose a date and time in the future.");
  if (startsAt.getTime() > Date.now() + 400 * 864e5) return bad("We can list events up to a year ahead.");
  const patch: Record<string, unknown> = {
    title, venue, city, starts_at: startsAt.toISOString(), description: str(f, "description", 3000),
    category: CATEGORIES.includes(str(f, "category")) ? str(f, "category") : before.category,
  };
  if (f.get("remove_flyer") === "on") patch.image_url = null;
  const flyer = await uploadFlyer(f.get("flyer"), before.slug);
  if (flyer.error) return bad(flyer.error);
  if (flyer.url) patch.image_url = flyer.url;

  // ── Tickets ──
  let raw: unknown = null;
  try { raw = JSON.parse(String(f.get("tiers") || "null")); } catch { /* checked below */ }
  if (!Array.isArray(raw)) return bad("Ticket types are missing. Refresh the page and try again.");
  const tiers: TierIn[] = raw.slice(0, 12).map((t: { id?: unknown; name?: unknown; price?: unknown; quantity?: unknown }) => ({
    id: typeof t.id === "string" ? t.id : undefined, name: String(t.name || "").trim().slice(0, 40), price: Math.round(Number(t.price)), quantity: Math.round(Number(t.quantity)),
  }));
  if (!tiers.length) return bad("Keep at least one ticket type.");
  if (tiers.some((t) => !t.name || !(t.price >= 0 && t.price <= 5_000_000) || !(t.quantity >= 0 && t.quantity <= 20_000)))
    return bad("Each ticket type needs a name, a price (₦0 to ₦5,000,000) and a quantity (0 to 20,000).");
  const current = new Map(before.ticket_types.map((t) => [t.id, t]));
  if (tiers.some((t) => t.id && !current.has(t.id))) return bad("A ticket type changed elsewhere. Refresh the page and try again.");
  for (const t of tiers) {
    const was = t.id ? current.get(t.id)! : null;
    if (was && t.quantity < was.sold) return bad(`${was.name}: ${was.sold} are already sold or held, so the quantity can't go below ${was.sold}. Set it to ${was.sold} to stop selling it.`);
  }
  const removed = before.ticket_types.filter((t) => !tiers.some((x) => x.id === t.id));
  const stuck = removed.find((t) => t.sold > 0);
  if (stuck) return bad(`${stuck.name} has tickets sold or held, so it can't be deleted. Set its quantity to ${stuck.sold} to stop selling it.`);

  // Save. Quantity updates are guarded so a buyer reserving at the same moment can't be oversold.
  for (const [i, t] of tiers.entries()) {
    if (t.id) {
      const { data } = await s.from("ticket_types").update({ name: t.name, price: t.price, quantity: t.quantity, sort: i })
        .eq("id", t.id).eq("event_id", id).lte("sold", t.quantity).select("id");
      if (!data?.length) return bad(`${t.name}: tickets were just bought, so that quantity is now too low. Refresh and try again.`, 409);
    } else {
      const { error } = await s.from("ticket_types").insert({ event_id: id, name: t.name, price: t.price, quantity: t.quantity, sort: i });
      if (error) return bad("Could not add a ticket type. Try again.", 500);
    }
  }
  if (removed.length) await s.from("ticket_types").delete().in("id", removed.map((t) => t.id)).eq("sold", 0);
  const { data: after } = await s.from("events").update(patch).eq("id", id).select("*, ticket_types(*)").single<EventRow & { ticket_types: TicketType[] }>();
  if (!after) return bad("Could not save. Try again.", 500);

  const notified = await emailEventChanged(host, mine.listing, before, after);
  return NextResponse.json({ ok: true, notified });
}
