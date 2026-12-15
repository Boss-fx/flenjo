import { NextResponse } from "next/server";
import { db, EventRow, OrderRow } from "@/lib/db";
import { config } from "@/lib/config";
import { naira, when } from "@/lib/util";
import { emailFrame, escapeHtml as esc, sendEmail } from "@/lib/email";

const LABEL: Record<OrderRow["status"], string> = {
  awaiting_payment: "Waiting for your transfer", paid_claimed: "Checking your payment",
  confirmed: "Confirmed: your QR tickets are on this page", rejected: "Payment not found", expired: "Expired",
};

/**
 * "Find my tickets": emails the buyer a link to each of their recent orders.
 * Always answers the same way, so it never reveals whether an email has orders.
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const done = NextResponse.json({ ok: true });
  if (String(b.company || "").trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return done;

  const s = db();
  const since = new Date(Date.now() - 180 * 86400e3).toISOString();
  const { data: orders } = await s.from("orders").select("*").eq("email", email)
    .in("status", ["awaiting_payment", "paid_claimed", "confirmed"]).gte("created_at", since)
    .order("created_at", { ascending: false }).limit(10).returns<OrderRow[]>();
  if (!orders?.length) return done;

  const ids = [...new Set(orders.flatMap((o) => [o.event_id, ...o.items.map((i) => i.event_id).filter((x): x is string => !!x)]))];
  const { data: events } = await s.from("events").select("id,title,starts_at").in("id", ids).returns<Pick<EventRow, "id" | "title" | "starts_at">[]>();
  const ev = (id?: string) => events?.find((e) => e.id === id);
  const site = config.siteUrl();
  const rows = orders.map((o) => {
    const titles = [...new Set([o.event_id, ...o.items.map((i) => i.event_id || o.event_id)])].map((id) => ev(id)).filter(Boolean)
      .map((e) => `${esc(e!.title)} <span style="color:#7a5566">(${esc(when(e!.starts_at))})</span>`).join("<br>");
    return `<tr><td style="padding:10px 0;border-bottom:1px solid #f0dcd8">${titles}<br><span style="font-size:12px;color:#7a5566">Order ${o.ref} · ${naira(o.total)} · ${LABEL[o.status]}</span></td>
      <td style="padding:10px 0;border-bottom:1px solid #f0dcd8;text-align:right"><a href="${site}/order/${o.ref}?t=${o.view_token}" style="background:#8c1d4f;color:#fff;padding:8px 14px;border-radius:999px;text-decoration:none;font-size:14px">Open</a></td></tr>`;
  }).join("");
  const name = esc(orders[0].buyer_name.split(" ")[0]);
  await sendEmail({
    to: email, toName: orders[0].buyer_name, subject: "Your Flenjo orders",
    html: emailFrame(`<p>Hi ${name}, here are your recent Flenjo orders. Confirmed orders show your QR tickets when you open them.</p>
  <table style="width:100%;border-collapse:collapse;margin:12px 0">${rows}</table>
  <p style="font-size:12px;color:#7a5566">Didn't ask for this? You can ignore this email; nobody else can see your orders from it.</p>`),
  });
  return done;
}
