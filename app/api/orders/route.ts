import { NextResponse } from "next/server";
import { db, EventRow, OrderItem, TicketType } from "@/lib/db";
import { config } from "@/lib/config";
import { fees, orderDiscount, orderRef, viewToken } from "@/lib/util";
import { confirmOrder } from "@/lib/orders";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b) return bad("Invalid request.");
  const name = String(b.name || "").trim().slice(0, 120);
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const phone = String(b.phone || "").trim().slice(0, 30);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || phone.replace(/\D/g, "").length < 10) return bad("Please enter your name, a valid email and phone number.");
  const want: { ticket_type_id: string; qty: number }[] = Array.isArray(b.items) ? b.items : [];
  if (!want.length || want.length > 20 || want.some((w) => !Number.isInteger(w.qty) || w.qty < 1 || w.qty > 10)) return bad("Choose between 1 and 10 tickets per type.");
  // Anti-hoarding: bots fill the hidden field or submit instantly; people buy at most MAX_TICKETS per order.
  if (String(b.company || "").trim()) return bad("Could not create your order. Please try again.");
  if (!Number.isFinite(Number(b.ms)) || Number(b.ms) < 2500) return bad("That was quick! Please check your details and tap the button again.");
  if (want.reduce((a, w) => a + w.qty, 0) > config.maxTicketsPerOrder()) return bad(`You can buy up to ${config.maxTicketsPerOrder()} tickets in one order.`);

  const s = db();
  await s.rpc("expire_stale_orders", { p_minutes: config.holdMinutes() });
  // One buyer can only hold a few unpaid orders at a time, so nobody can lock up a whole event.
  const holding = async (col: "email" | "phone", v: string) =>
    (await s.from("orders").select("id", { count: "exact", head: true }).eq(col, v).eq("status", "awaiting_payment")).count || 0;
  if (Math.max(await holding("email", email), await holding("phone", phone)) >= config.maxOpenOrders())
    return bad("You already have unpaid orders waiting. Pay for them, or wait for them to expire, before booking more. Lost the link? Use Find my tickets.", 429);
  const { data: ev } = await s.from("events").select("*").eq("id", b.eventId).eq("published", true).maybeSingle<EventRow>();
  if (!ev) return bad("This event is not available.", 404);
  // Lines may come from this event and from other upcoming events added in the same payment.
  const { data: types } = await s.from("ticket_types").select("*").in("id", want.map((w) => w.ticket_type_id)).returns<TicketType[]>();
  const eventIds = [...new Set((types || []).map((t) => t.event_id))];
  if (eventIds.length > 5) return bad("You can book up to 5 events in one payment.");
  const { data: evs } = await s.from("events").select("*").in("id", eventIds).eq("published", true).returns<EventRow[]>();
  const open = new Map((evs || []).filter((e) => new Date(e.starts_at).getTime() >= Date.now() - 6 * 3600e3).map((e) => [e.id, e]));
  const items: OrderItem[] = [];
  for (const w of want) {
    const t = types?.find((x) => x.id === w.ticket_type_id);
    if (!t) return bad("One of the ticket types no longer exists.");
    const e = open.get(t.event_id);
    if (!e) return bad("One of the events is no longer on sale.");
    if (e.sales_paused) return bad(`Ticket sales for ${e.title} are paused by the host right now. Please check back soon.`, 409);
    items.push({ ticket_type_id: t.id, name: t.name, price: t.price, qty: w.qty, event_id: e.id, event_title: e.title });
  }
  if (items.length > 20) return bad("Too many ticket types in one order.");
  const qty = items.reduce((a, i) => a + i.qty, 0);
  const gross = items.reduce((a, i) => a + i.price * i.qty, 0);
  const eventsInOrder = new Set(items.map((i) => i.event_id)).size;
  // Stored subtotal is after the discount; the order page shows the difference from the item lines.
  const { amount: off } = orderDiscount(gross, qty, eventsInOrder, {
    bundlePercent: config.bundlePercent(), bundleMinQty: config.bundleMinQty(), multiEventPercent: config.multiEventPercent(),
  });
  const subtotal = gross - off;
  const fee = fees(subtotal, qty, config.feePercent(), config.feeFlat());

  const { error: holdErr } = await s.rpc("reserve_tickets", { p_items: items });
  if (holdErr) return bad("Sorry, there aren't enough tickets left for that selection.", 409);

  const ref = orderRef(), token = viewToken();
  const { error } = await s.from("orders").insert({
    ref, view_token: token, event_id: items.some((i) => i.event_id === ev.id) ? ev.id : items[0].event_id, buyer_name: name, email, phone, items, subtotal, fee, total: subtotal + fee,
  });
  if (error) {
    await s.rpc("release_tickets", { p_items: items });
    return bad("Could not create your order. Please try again.", 500);
  }
  if (subtotal + fee === 0) await confirmOrder(ref); // free tickets go out at once
  return NextResponse.json({ ref, token });
}
