import "server-only";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { config } from "./config";

let client: SupabaseClient | null = null;
/** Server-only Supabase client with the service-role key. Never import this from a client component. */
export function db(): SupabaseClient {
  if (!client) client = createClient(config.supabaseUrl(), config.serviceKey(), { auth: { persistSession: false } });
  return client;
}

export type TicketType = { id: string; event_id: string; name: string; price: number; quantity: number; sold: number; sort: number };
export type EventRow = { id: string; slug: string; title: string; description: string; venue: string; city: string; category: string; starts_at: string; published: boolean; image_url: string | null; source_url: string | null; sales_paused?: boolean };
/** One ticket line. event_id/event_title are set on every new line; older orders only have the order's own event_id. */
export type OrderItem = { ticket_type_id: string; name: string; price: number; qty: number; event_id?: string; event_title?: string };
export type OrderRow = {
  id: string; ref: string; view_token: string; event_id: string; buyer_name: string; email: string; phone: string;
  items: OrderItem[]; subtotal: number; fee: number; total: number;
  status: "awaiting_payment" | "paid_claimed" | "confirmed" | "rejected" | "expired";
  receipt_path: string | null; claimed_at: string | null; decided_at: string | null; created_at: string;
};
export type TicketRow = { id: string; code: string; order_id: string; event_id: string; ticket_type_name: string; holder_name: string; checked_in_at: string | null };

export async function expireStale() {
  await db().rpc("expire_stale_orders", { p_minutes: config.holdMinutes() });
}

/** A host sub-account. Hosts sign in with an emailed link; payout_* is their default payout account. */
export type HostRow = {
  id: string; email: string; name: string; brand: string; phone: string;
  payout_bank: string; payout_name: string; payout_number: string; created_at: string; password_hash?: string;
};
/** A host's checkout for one event: who runs it and which account Flenjo pays its ticket sales into. */
export type ListingRow = {
  event_id: string; host_id: string; payout_bank: string; payout_name: string; payout_number: string;
  status: "pending" | "approved" | "rejected"; note: string; paid_out: number; created_at: string; decided_at: string | null;
};
