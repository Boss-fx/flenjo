import "server-only";
import { db, EventRow, HostRow, ListingRow, OrderRow, TicketRow, TicketType } from "./db";
import { config } from "./config";
import { emailFrame, escapeHtml as esc, sendEmail } from "./email";
import { naira, when } from "./util";
import { signInLink } from "./hostAuth";

const site = () => config.siteUrl();
const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#8c1d4f;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">${label}</a></p>`;
const first = (n: string) => esc(n.trim().split(/\s+/)[0] || "there");
export const teamEmail = () => process.env.CONTACT_EMAIL || "flenjo.vibes@gmail.com";
/** "Kuda Microfinance Bank · •••• 6287" */
export const maskedAccount = (bank: string, number: string) => `${bank} · •••• ${number.slice(-4)}`;

/** Checks a payout account typed by a host. Returns the cleaned values or an error. */
export function payoutFrom(f: { get(k: string): unknown }): { ok: false; error: string } | { ok: true; bank: string; name: string; number: string } {
  const bank = String(f.get("payout_bank") || "").trim().slice(0, 80);
  const name = String(f.get("payout_name") || "").trim().slice(0, 120);
  const number = String(f.get("payout_number") || "").replace(/\D/g, "");
  if (!bank || !name || !/^\d{10}$/.test(number)) return { ok: false, error: "Add the payout bank, account name and 10-digit account number." };
  return { ok: true, bank, name, number };
}

/** The host's own event and its checkout, or null if it isn't theirs. */
export async function hostEvent(host: HostRow, eventId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return null;
  const s = db();
  const { data: l } = await s.from("listings").select("*").eq("event_id", eventId).eq("host_id", host.id).maybeSingle<ListingRow>();
  if (!l) return null;
  const { data: e } = await s.from("events").select("*, ticket_types(*)").eq("id", eventId).maybeSingle<EventRow & { ticket_types: TicketType[] }>();
  return e ? { listing: l, event: e } : null;
}

export async function emailSignIn(h: Pick<HostRow, "id" | "email" | "name">, isNew: boolean) {
  return sendEmail({
    to: h.email, toName: h.name, subject: isNew ? "Welcome to Flenjo for hosts" : "Your Flenjo host sign-in link",
    html: emailFrame(`<p>Hi ${first(h.name)}, ${isNew ? "your Flenjo host account is ready." : "here's your sign-in link."}</p>
<p>Tap below to sign in. The link works for 30 minutes; after that, ask for a new one at ${site()}/host</p>${button(signInLink(h.id), "Sign in to my host account")}
<p style="font-size:12px;color:#7a5566">Didn't ask for this? You can ignore this email.</p>`),
  });
}

/** Host confirmation plus a heads-up for the team, right after a checkout request. */
export async function emailRequested(h: HostRow, l: ListingRow, e: EventRow, tiers: { name: string; price: number; quantity: number }[]) {
  const rows = [["Host", `${h.name}${h.brand ? ` (${h.brand})` : ""}`], ["Email", h.email], ["Phone", h.phone], ["Event", e.title], ["When", when(e.starts_at)],
    ["Where", `${e.venue}, ${e.city}`], ["Tickets", tiers.map((t) => `${t.name}: ${naira(t.price)} × ${t.quantity}`).join("\n")],
    ["Payout to", `${l.payout_name}\n${l.payout_bank} ${l.payout_number}`], ["Description", e.description]]
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#7a5566;vertical-align:top">${k}</td><td style="padding:6px 0;white-space:pre-line">${esc(v)}</td></tr>`).join("");
  await Promise.all([
    sendEmail({
      to: h.email, toName: h.name, subject: `Checkout requested: ${e.title}`,
      html: emailFrame(`<p>Hi ${first(h.name)}, we've got <b>${esc(e.title)}</b>.</p>
<p>We usually review within a day and will email you when your checkout page is live. Ticket sales will be paid to <b>${esc(l.payout_name)}</b>, ${esc(maskedAccount(l.payout_bank, l.payout_number))}.</p>${button(`${site()}/host/events/${e.id}`, "Open my event")}`),
    }),
    sendEmail({
      to: teamEmail(), toName: "Flenjo team", replyTo: h.email, subject: `Checkout request: ${e.title}${h.brand ? ` (${h.brand})` : ""}`,
      html: emailFrame(`<p><b>A host requested a checkout</b></p><table style="border-collapse:collapse">${rows}</table>${button(`${site()}/admin/events`, "Review in admin")}`),
    }),
  ]);
}

/** Tells the host the team approved or declined their checkout. */
export async function emailDecision(h: HostRow, l: ListingRow, e: EventRow) {
  const live = l.status === "approved";
  return sendEmail({
    to: h.email, toName: h.name, subject: live ? `You're live on Flenjo: ${e.title}` : `About your Flenjo event: ${e.title}`,
    html: emailFrame(live
      ? `<p>Good news, ${first(h.name)}! <b>${esc(e.title)}</b> is live and selling.</p>
<p>Your checkout link: <a href="${site()}/e/${e.slug}">${site()}/e/${e.slug}</a></p>
<p>Track sales, see your crowd and scan tickets at the door from your host account.</p>${button(`${site()}/host/events/${e.id}`, "Open my event")}`
      : `<p>Hi ${first(h.name)}, we couldn't approve <b>${esc(e.title)}</b> as submitted.</p>${l.note ? `<p><b>Why:</b> ${esc(l.note)}</p>` : ""}
<p>Reply to this email and we'll help you get it right.</p>`),
  });
}

/** Buyers of an event (confirmed orders only), one entry per email. */
async function buyersOf(eventId: string) {
  const s = db();
  const [{ data: a }, { data: b }] = await Promise.all([
    s.from("orders").select("*").eq("status", "confirmed").contains("items", [{ event_id: eventId }]).returns<OrderRow[]>(),
    s.from("orders").select("*").eq("status", "confirmed").eq("event_id", eventId).returns<OrderRow[]>(),
  ]);
  const seen = new Map<string, OrderRow>();
  for (const o of [...(a || []), ...(b || [])]) if (!seen.has(o.email)) seen.set(o.email, o);
  return [...seen.values()];
}

/** Sends many emails through Resend's batch endpoint (100 per call), falling back to one by one. */
async function sendMany(msgs: { to: string; toName: string; subject: string; html: string; replyTo?: string }[]) {
  const key = config.resendKey();
  if (!key) { for (const m of msgs) await sendEmail(m); return msgs.length; }
  let sent = 0;
  for (let i = 0; i < msgs.length; i += 100) {
    const chunk = msgs.slice(i, i + 100);
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify(chunk.map((m) => ({ from: config.resendFrom(), to: [m.to], reply_to: m.replyTo || config.replyTo(), subject: m.subject, html: m.html }))),
    }).catch(() => null);
    if (res?.ok) sent += chunk.length; else console.error("resend batch failed", res?.status, await res?.text().catch(() => ""));
  }
  return sent;
}

/**
 * After a host edits an event: buyers with tickets hear about a new date, time or venue,
 * and the Flenjo team gets a note of every change to a live event. Returns how many buyers were emailed.
 */
export async function emailEventChanged(h: HostRow, l: ListingRow, before: EventRow & { ticket_types: TicketType[] }, after: EventRow & { ticket_types: TicketType[] }) {
  const changes: string[] = [];
  const diff = (label: string, a: string, b: string) => { if (a !== b) changes.push(`${label}: ${a || "(none)"} → ${b || "(none)"}`); };
  diff("Name", before.title, after.title);
  diff("When", when(before.starts_at), when(after.starts_at));
  diff("Venue", `${before.venue}, ${before.city}`, `${after.venue}, ${after.city}`);
  diff("Category", before.category, after.category);
  if (before.description !== after.description) changes.push("Description updated");
  if (before.image_url !== after.image_url) changes.push(after.image_url ? "New flyer" : "Flyer removed (Flenjo cover shown)");
  const tierText = (t: TicketType[]) => [...t].sort((x, y) => x.sort - y.sort).map((x) => `${x.name} ${naira(x.price)} × ${x.quantity}`).join(", ");
  diff("Tickets", tierText(before.ticket_types), tierText(after.ticket_types));
  if (!changes.length) return 0;

  let notified = 0;
  const logistics = before.starts_at !== after.starts_at || before.venue !== after.venue || before.city !== after.city;
  if (logistics && l.status === "approved") {
    const buyers = await buyersOf(after.id);
    notified = await sendMany(buyers.map((o) => ({
      to: o.email, toName: o.buyer_name, subject: `Update: ${after.title} has changed`,
      html: emailFrame(`<p>Hi ${first(o.buyer_name)}, the host has updated <b>${esc(after.title)}</b>.</p>
<p><b>When:</b> ${esc(when(after.starts_at))}<br><b>Where:</b> ${esc(after.venue)}, ${esc(after.city)}</p>
${before.starts_at !== after.starts_at ? `<p style="color:#7a5566">Was: ${esc(when(before.starts_at))}</p>` : ""}${before.venue !== after.venue || before.city !== after.city ? `<p style="color:#7a5566">Was: ${esc(before.venue)}, ${esc(before.city)}</p>` : ""}
<p>Your tickets are still valid. Can't make the new date or place? Reply within 7 days and we'll help, as our Terms explain.</p>
${button(`${site()}/order/${o.ref}?t=${o.view_token}`, "View my tickets")}`),
    })));
  }
  if (l.status === "approved") {
    await sendEmail({
      to: teamEmail(), toName: "Flenjo team", replyTo: h.email, subject: `Host edited: ${after.title}`,
      html: emailFrame(`<p><b>${esc(h.brand || h.name)}</b> changed a live event.</p><ul>${changes.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
${notified ? `<p>${notified} ticket holder${notified === 1 ? " was" : "s were"} emailed about the new date or venue.</p>` : ""}${button(`${site()}/e/${after.slug}`, "View event page")}`),
    });
  }
  return notified;
}

export type HostStats = {
  types: { id: string; name: string; price: number; quantity: number; confirmed: number; held: number; left: number }[];
  revenue: number; confirmedTickets: number; pendingOrders: number; checkedIn: number;
  orders: { ref: string; who: string; qty: number; amount: number; status: OrderRow["status"]; at: string }[];
  crowd: { name: string; type: string; code: string; checkedIn: string | null }[];
};

/** Everything the host dashboard shows. Ticket revenue is after deals; service fees are Flenjo's. */
export async function hostStats(e: EventRow & { ticket_types: TicketType[] }): Promise<HostStats> {
  const s = db();
  const [{ data: a }, { data: b }, { data: tix }] = await Promise.all([
    s.from("orders").select("*").contains("items", [{ event_id: e.id }]).order("created_at", { ascending: false }).returns<OrderRow[]>(),
    s.from("orders").select("*").eq("event_id", e.id).order("created_at", { ascending: false }).returns<OrderRow[]>(),
    s.from("tickets").select("*").eq("event_id", e.id).order("holder_name").returns<TicketRow[]>(),
  ]);
  const byRef = new Map([...(a || []), ...(b || [])].map((o) => [o.ref, o]));
  const all = [...byRef.values()].sort((x, y) => y.created_at.localeCompare(x.created_at));
  const mine = (o: OrderRow) => o.items.filter((i) => (i.event_id || o.event_id) === e.id);
  const confirmedBy = new Map<string, number>();
  let revenue = 0;
  for (const o of all.filter((x) => x.status === "confirmed")) {
    const gross = o.items.reduce((t, i) => t + i.price * i.qty, 0);
    for (const i of mine(o)) {
      confirmedBy.set(i.ticket_type_id, (confirmedBy.get(i.ticket_type_id) || 0) + i.qty);
      revenue += gross ? Math.round((i.price * i.qty * o.subtotal) / gross) : 0;
    }
  }
  const types = [...e.ticket_types].sort((x, y) => x.sort - y.sort).map((t) => {
    const confirmed = confirmedBy.get(t.id) || 0;
    return { id: t.id, name: t.name, price: t.price, quantity: t.quantity, confirmed, held: Math.max(0, t.sold - confirmed), left: Math.max(0, t.quantity - t.sold) };
  });
  const short = (n: string) => { const p = n.trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0]; };
  return {
    types, revenue,
    confirmedTickets: types.reduce((t, x) => t + x.confirmed, 0),
    pendingOrders: all.filter((o) => o.status === "awaiting_payment" || o.status === "paid_claimed").length,
    checkedIn: (tix || []).filter((t) => t.checked_in_at).length,
    orders: all.slice(0, 50).map((o) => {
      const lines = mine(o), gross = o.items.reduce((t, i) => t + i.price * i.qty, 0);
      return { ref: o.ref, who: short(o.buyer_name), qty: lines.reduce((t, i) => t + i.qty, 0), status: o.status, at: o.created_at,
        amount: gross ? Math.round((lines.reduce((t, i) => t + i.price * i.qty, 0) * o.subtotal) / gross) : 0 };
    }),
    crowd: (tix || []).map((t) => ({ name: t.holder_name, type: t.ticket_type_name, code: "…" + t.code.slice(-4), checkedIn: t.checked_in_at })),
  };
}
