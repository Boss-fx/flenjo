import "server-only";
import QRCode from "qrcode";
import { config } from "./config";
import type { EventRow, OrderRow, TicketRow } from "./db";
import { when, naira } from "./util";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Sends the tickets by email through Brevo. Returns false (without throwing) if email is not configured or fails. */
export async function sendTicketsEmail(order: OrderRow, event: EventRow, tickets: TicketRow[]): Promise<boolean> {
  const key = config.brevoKey();
  if (!key) return false;
  const site = config.siteUrl();
  const link = `${site}/order/${order.ref}?t=${order.view_token}`;
  const attachments = await Promise.all(
    tickets.map(async (t, i) => ({
      name: `flenjo-ticket-${i + 1}-${t.code}.png`,
      content: (await QRCode.toBuffer(`${site}/t/${t.code}`, { width: 600, margin: 2 })).toString("base64"),
    })),
  );
  const rows = tickets.map((t, i) => `<tr><td style="padding:6px 0">Ticket ${i + 1}: <b>${esc(t.ticket_type_name)}</b></td><td style="padding:6px 0;font-family:monospace;text-align:right">${t.code}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2a0f1f">
  <div style="background:#8c1d4f;color:#fbeeea;padding:22px 24px;border-radius:14px 14px 0 0"><div style="font-family:Georgia,serif;font-style:italic;font-size:28px">flenjo</div><div style="font-size:13px;opacity:.85">tickets to the soft life</div></div>
  <div style="border:1px solid #f0dcd8;border-top:0;padding:24px;border-radius:0 0 14px 14px">
  <p>Hi ${esc(order.buyer_name)}, your payment is confirmed. You're going to <b>${esc(event.title)}</b>!</p>
  <p style="color:#7a5566">${esc(when(event.starts_at))} · ${esc(event.venue)}, ${esc(event.city)}</p>
  <table style="width:100%;border-collapse:collapse;margin:12px 0">${rows}</table>
  <p>Your QR codes are attached, one per ticket. Show them at the door from your phone. They work without data.</p>
  <p><a href="${link}" style="display:inline-block;background:#8c1d4f;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">View my tickets</a></p>
  <p style="font-size:12px;color:#7a5566">Order ${order.ref} · ${naira(order.total)} paid. Each QR code admits one person once.</p></div></div>`;
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: config.emailFrom(), name: config.emailFromName() },
      to: [{ email: order.email, name: order.buyer_name }],
      subject: `Your tickets: ${event.title}`,
      htmlContent: html,
      attachment: attachments,
    }),
  }).catch(() => null);
  return !!res && res.ok;
}
