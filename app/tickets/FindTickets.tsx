"use client";
import { useState } from "react";

export default function FindTickets() {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setState("busy");
    const f = new FormData(ev.currentTarget);
    await fetch("/api/orders/lookup", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: f.get("email"), company: f.get("company") }) }).catch(() => null);
    setState("sent");
  }
  if (state === "sent") return (
    <div className="panel" style={{ marginTop: 20 }}>
      <b>Check your inbox.</b>
      <p className="mut" style={{ margin: "6px 0 0" }}>If we have orders for that email, the links are on their way. Look in Spam or Promotions too. Nothing after 10 minutes? Check you used the same email as when you booked.</p>
    </div>
  );
  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12, marginTop: 20 }}>
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
      <button className="btn" disabled={state === "busy"} style={{ minHeight: 50 }}>{state === "busy" ? "Sending…" : "Email my order links"}</button>
    </form>
  );
}
