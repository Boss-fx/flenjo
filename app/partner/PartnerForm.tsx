"use client";
import { useState } from "react";
import { track } from "../Measure";

export default function PartnerForm() {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [shownAt] = useState(() => Date.now());
  const [wa, setWa] = useState("");
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setState("busy");
    const body = Object.fromEntries(new FormData(ev.currentTarget).entries());
    const res = await fetch("/api/partner", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, ms: Date.now() - shownAt }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setWa(j.whatsapp || "");
    if (res?.ok) { setState("sent"); track("generate_lead", { lead_source: "partner_page" }); } else setState("error");
  }
  if (state === "sent") return (
    <div className="panel" style={{ marginTop: 16 }}>
      <b>Thanks! We&apos;ve got your details.</b>
      <p className="mut" style={{ margin: "6px 0 0" }}>The Flenjo team will reach out soon.{wa && <> Want to talk now? <a href={wa}>Message us on WhatsApp</a>.</>}</p>
    </div>
  );
  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12, marginTop: 16 }}>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <label>Your name<input name="name" required autoComplete="name" /></label>
        <label>Brand or company<input name="brand" autoComplete="organization" /></label>
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Phone / WhatsApp<input name="phone" type="tel" required autoComplete="tel" placeholder="0801 234 5678" /></label>
        <label>Event name<input name="event" required /></label>
        <label>Date (or rough date)<input name="date" placeholder="e.g. 14 Feb 2027" /></label>
        <label>City and venue<input name="venue" placeholder="e.g. Lekki, Lagos" /></label>
        <label>Expected guests<select name="size" defaultValue="">
          <option value="" disabled>Choose one</option><option>Under 100</option><option>100–500</option><option>500–2,000</option><option>Over 2,000</option>
        </select></label>
      </div>
      <label>Anything else? (ticket types, prices, links to past events)<textarea name="message" rows={4} /></label>
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
      {state === "error" && <p className="err">That didn&apos;t send. Check the fields and try again{wa ? <>, or <a href={wa}>message us on WhatsApp</a></> : ""}.</p>}
      <button className="btn" disabled={state === "busy"} style={{ minHeight: 52 }}>{state === "busy" ? "Sending…" : "Send to the Flenjo team"}</button>
    </form>
  );
}
