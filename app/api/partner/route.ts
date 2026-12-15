import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { emailFrame, escapeHtml as esc, sendEmail } from "@/lib/email";
import { contactEmail } from "../../legal";

const FIELDS: [string, string][] = [["name", "Name"], ["brand", "Brand"], ["email", "Email"], ["phone", "Phone"], ["event", "Event"], ["date", "Date"], ["venue", "City / venue"], ["size", "Expected guests"], ["message", "Notes"]];

/** Organiser enquiry from /partner: emailed to the Flenjo team, with the organiser as reply-to. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const v = Object.fromEntries(FIELDS.map(([k]) => [k, String(b[k] || "").trim().slice(0, k === "message" ? 2000 : 200)]));
  const wa = config.supportWhatsapp();
  const whatsapp = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi Flenjo, I'm ${v.name || "an organiser"} and I'd like to sell tickets for ${v.event || "my event"}.`)}` : "";
  if (String(b.company || "").trim() || Number(b.ms) < 2500) return NextResponse.json({ ok: true, whatsapp }); // quietly drop bots
  if (!v.name || !v.event || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) || v.phone.replace(/\D/g, "").length < 10)
    return NextResponse.json({ error: "Please add your name, event, a valid email and phone number.", whatsapp }, { status: 400 });
  const rows = FIELDS.filter(([k]) => v[k]).map(([k, label]) => `<tr><td style="padding:6px 12px 6px 0;color:#7a5566;vertical-align:top">${label}</td><td style="padding:6px 0;white-space:pre-line">${esc(v[k])}</td></tr>`).join("");
  const sent = await sendEmail({
    to: contactEmail(), toName: "Flenjo team", replyTo: v.email,
    subject: `New organiser: ${v.event}${v.brand ? ` (${v.brand})` : ""}`,
    html: emailFrame(`<p><b>New partner enquiry from flenjo.live/partner</b></p><table style="border-collapse:collapse">${rows}</table><p style="font-size:12px;color:#7a5566">Reply to this email to answer ${esc(v.name)} directly.</p>`),
  });
  if (!sent) return NextResponse.json({ error: "We couldn't send that just now.", whatsapp }, { status: 502 });
  return NextResponse.json({ ok: true, whatsapp });
}
