import "server-only";
import { db, EventRow, OrderRow, TicketRow } from "./db";
import { ticketCode } from "./util";
import { sendTicketsEmail } from "./email";

/** Confirms a paid order: creates one ticket per seat, emails them. Safe to call twice. */
export async function confirmOrder(ref: string): Promise<{ ok: boolean; emailed?: boolean; error?: string; order?: OrderRow }> {
  const s = db();
  // Only one confirm can win: flip status first, guarded by its current value.
  const { data: order, error } = await s.from("orders").update({ status: "confirmed", decided_at: new Date().toISOString() })
    .eq("ref", ref).in("status", ["awaiting_payment", "paid_claimed"]).select().single<OrderRow>();
  if (error || !order) return { ok: false, error: "Order not found or already handled." };
  const tickets = order.items.flatMap((it) => Array.from({ length: it.qty }, () => ({
    code: ticketCode(), order_id: order.id, event_id: it.event_id || order.event_id, ticket_type_name: it.name, holder_name: order.buyer_name,
  })));
  const { data: made, error: e2 } = await s.from("tickets").insert(tickets).select().returns<TicketRow[]>();
  if (e2 || !made) return { ok: false, error: "Could not create tickets: " + e2?.message };
  const ids = [...new Set(made.map((t) => t.event_id))];
  const { data: events } = await s.from("events").select("*").in("id", ids).returns<EventRow[]>();
  const emailed = events?.length ? await sendTicketsEmail(order, events, made) : false;
  return { ok: true, emailed, order };
}

export async function rejectOrder(ref: string) {
  const s = db();
  const { data: order } = await s.from("orders").update({ status: "rejected", decided_at: new Date().toISOString() })
    .eq("ref", ref).in("status", ["awaiting_payment", "paid_claimed"]).select().single<OrderRow>();
  if (!order) return false;
  await s.rpc("release_tickets", { p_items: order.items });
  return true;
}
