import { NextResponse } from "next/server";
import { db, EventRow, OrderItem, TicketType } from "@/lib/db";
import { config } from "@/lib/config";
import { bundleDiscount, fees, orderRef, viewToken } from "@/lib/util";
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
  if (!want.length || want.some((w) => !Number.isInteger(w.qty) || w.qty < 1 || w.qty > 10)) return bad("Choose between 1 and 10 tickets per type.");

  const s = db();
  await s.rpc("expire_stale_orders", { p_minutes: config.holdMinutes() });
  const { data: ev } = await s.from("events").select("*").eq("id", b.eventId).eq("published", true).maybeSingle<EventRow>();
  if (!ev) return bad("This event is not available.", 404);
  const { data: types } = await s.from("ticket_types").select("*").eq("event_id", ev.id).returns<TicketType[]>();
  const items: OrderItem[] = [];
  for (const w of want) {
    const t = types?.find((x) => x.id === w.ticket_type_id);
    if (!t) return bad("One of the ticket types no longer exists.");
    items.push({ ticket_type_id: t.id, name: t.name, price: t.price, qty: w.qty });
  }
  const qty = items.reduce((a, i) => a + i.qty, 0);
  const gross = items.reduce((a, i) => a + i.price * i.qty, 0);
  // Stored subtotal is after the bundle discount; the order page shows the difference from the item lines.
  const subtotal = gross - bundleDiscount(gross, qty, config.bundlePercent(), config.bundleMinQty());
  const fee = fees(subtotal, qty, config.feePercent(), config.feeFlat());

  const { error: holdErr } = await s.rpc("reserve_tickets", { p_items: items });
  if (holdErr) return bad("Sorry, there aren't enough tickets left for that selection.", 409);

  const ref = orderRef(), token = viewToken();
  const { error } = await s.from("orders").insert({
    ref, view_token: token, event_id: ev.id, buyer_name: name, email, phone, items, subtotal, fee, total: subtotal + fee,
  });
  if (error) {
    await s.rpc("release_tickets", { p_items: items });
    return bad("Could not create your order. Please try again.", 500);
  }
  if (subtotal + fee === 0) await confirmOrder(ref); // free tickets go out at once
  return NextResponse.json({ ref, token });
}
