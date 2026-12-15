import "server-only";
import QRCode from "qrcode";
import { config } from "./config";
import type { EventRow, OrderRow, TicketRow } from "./db";
import { when, naira } from "./util";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Sends the tickets by email (Resend, or Brevo as a fallback). Returns false (without throwing) if email is not configured or fails. */
export async function sendTicketsEmail(order: OrderRow, events: EventRow[], tickets: TicketRow[]): Promise<boolean> {
  if (!config.resendKey() && !config.brevoKey()) return false;
  const site = config.siteUrl();
  const link = `${site}/order/${order.ref}?t=${order.view_token}`;
  const ordered = [...events].sort((x, y) => x.starts_at.localeCompare(y.starts_at));
  const attachments = await Promise.all(
    tickets.map(async (t, i) => ({
      name: `flenjo-ticket-${i + 1}-${t.code}.png`,
      content: (await QRCode.toBuffer(`${site}/t/${t.code}`, { width: 600, margin: 2 })).toString("base64"),
    })),
  );
  let n = 0;
  const blocks = ordered.map((ev) => {
    const rows = tickets.filter((t) => t.event_id === ev.id).map((t) => `<tr><td style="padding:6px 0">Ticket ${++n}: <b>${esc(t.ticket_type_name)}</b></td><td style="padding:6px 0;font-family:monospace;text-align:right">${t.code}</td></tr>`).join("");
    return `<p style="margin:18px 0 0"><b>${esc(ev.title)}</b><br><span style="color:#7a5566">${esc(when(ev.starts_at))} · ${esc(ev.venue)}, ${esc(ev.city)}</span></p>
  <table style="width:100%;border-collapse:collapse;margin:6px 0">${rows}</table>`;
  }).join("");
  const going = ordered.length === 1 ? `<b>${esc(ordered[0].title)}</b>` : `${ordered.length} events`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2a0f1f">
  <div style="background:#8c1d4f;color:#fbeeea;padding:22px 24px;border-radius:14px 14px 0 0"><div style="font-family:Georgia,serif;font-style:italic;font-size:28px">flenjo</div><div style="font-size:13px;opacity:.85">tickets to the soft life</div></div>
  <div style="border:1px solid #f0dcd8;border-top:0;padding:24px;border-radius:0 0 14px 14px">
  <p>Hi ${esc(order.buyer_name)}, your payment is confirmed. You're going to ${going}!</p>
  ${blocks}
  <p>Your QR codes are attached, one per ticket. Show them at the door from your phone. They work without data.</p>
  <p><a href="${link}" style="display:inline-block;background:#8c1d4f;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">View my tickets</a></p>
  <p style="font-size:12px;color:#7a5566">Order ${order.ref} · ${naira(order.total)} paid. Each QR code admits one person once.</p></div></div>`;
  const subject = ordered.length === 1 ? `Your tickets: ${ordered[0].title}` : `Your Flenjo tickets: ${ordered.map((e) => e.title).join(" + ")}`;
  return sendEmail({ to: order.email, toName: order.buyer_name, subject, html, attachments });
}

type Attachment = { name: string; content: string };

/** Wraps body HTML in the Flenjo email frame used by every message. */
export function emailFrame(body: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2a0f1f">
  <div style="background:#8c1d4f;color:#fbeeea;padding:22px 24px;border-radius:14px 14px 0 0"><div style="font-family:Georgia,serif;font-style:italic;font-size:28px">flenjo</div><div style="font-size:13px;opacity:.85">tickets to the soft life</div></div>
  <div style="border:1px solid #f0dcd8;border-top:0;padding:24px;border-radius:0 0 14px 14px">${body}</div></div>`;
}
export { esc as escapeHtml };

/** Sends one email through Resend (preferred) or Brevo (fallback). Returns false, without throwing, when neither works. */
export async function sendEmail(m: { to: string; toName: string; subject: string; html: string; attachments?: Attachment[]; replyTo?: string }): Promise<boolean> {
  const attachments = m.attachments || [];
  const resend = config.resendKey();
  if (resend) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: config.resendFrom(),
        to: [m.to],
        reply_to: m.replyTo || config.replyTo() || undefined,
        subject: m.subject,
        html: m.html,
        attachments: attachments.length ? attachments.map((a) => ({ filename: a.name, content: a.content })) : undefined,
      }),
    }).catch((e) => { console.error("resend: request failed", e); return null; });
    if (res && !res.ok) console.error("resend: send failed", res.status, await res.text().catch(() => ""));
    return !!res && res.ok;
  }
  const key = config.brevoKey();
  if (!key) return false;
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: config.emailFrom(), name: config.emailFromName() },
      to: [{ email: m.to, name: m.toName }],
      subject: m.subject,
      htmlContent: m.html,
      attachment: attachments.length ? attachments : undefined,
    }),
  }).catch(() => null);
  return !!res && res.ok;
}
