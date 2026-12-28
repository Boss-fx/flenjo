"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { PayoutFields } from "../ui";
import { track } from "../../Measure";

type Tier = { name: string; price: string; quantity: string };
const naira = (n: number) => (n === 0 ? "Free" : "₦" + n.toLocaleString("en-NG"));

/** A host's checkout request: event details, ticket types, flyer and the account Flenjo pays sales into. */
export default function RequestForm({ payout, feePercent, feeFlat }: { payout: { bank: string; name: string; number: string }; feePercent: number; feeFlat: number }) {
  const [tiers, setTiers] = useState<Tier[]>([{ name: "Regular", price: "", quantity: "" }]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const r = useRouter();
  const set = (i: number, k: keyof Tier, v: string) => setTiers((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const potential = tiers.reduce((a, t) => a + (Number(t.price) || 0) * (Number(t.quantity) || 0), 0);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(ev.currentTarget);
    f.set("tiers", JSON.stringify(tiers));
    const res = await fetch("/api/host/request", { method: "POST", body: f }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) { setErr(j.error || "That didn't send. Check your connection and try again."); return; }
    track("generate_lead", { lead_source: "host_checkout_request" });
    r.push(`/host/events/${j.id}?new=1`);
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
      <div className="panel" style={{ display: "grid", gap: 12 }}>
        <b style={{ fontSize: 18 }}>1. Your event</b>
        <label>Event name<input name="title" required maxLength={120} /></label>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <label>Date<input name="date" type="date" required /></label>
          <label>Start time (Lagos)<input name="time" type="time" defaultValue="19:00" required /></label>
          <label>Category<select name="category" defaultValue="Parties">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          <label>Venue<input name="venue" required maxLength={120} placeholder="e.g. The Rooftop, Lekki" /></label>
          <label>City<input name="city" required defaultValue="Lagos" maxLength={60} /></label>
        </div>
        <label>Description<textarea name="description" rows={5} maxLength={3000} placeholder="Line-up, dress code, what's included, age limit…" /></label>
        <label>Flyer (optional: JPG, PNG or WebP under 4 MB. No flyer? We make you a Flenjo cover.)<input type="file" name="flyer" accept="image/jpeg,image/png,image/webp" /></label>
      </div>

      <div className="panel" style={{ display: "grid", gap: 12 }}>
        <b style={{ fontSize: 18 }}>2. Tickets</b>
        {tiers.map((t, i) => (
          <div key={i} style={{ display: "grid", gap: 8, gridTemplateColumns: "2fr 1fr 1fr auto", alignItems: "end" }}>
            <label>Ticket name<input value={t.name} onChange={(e) => set(i, "name", e.target.value)} required maxLength={40} placeholder="e.g. VIP" /></label>
            <label>Price ₦<input value={t.price} onChange={(e) => set(i, "price", e.target.value.replace(/\D/g, ""))} required inputMode="numeric" placeholder="5000" /></label>
            <label>How many<input value={t.quantity} onChange={(e) => set(i, "quantity", e.target.value.replace(/\D/g, ""))} required inputMode="numeric" placeholder="200" /></label>
            {tiers.length > 1 ? <button type="button" className="btn ghost" onClick={() => setTiers((x) => x.filter((_, j) => j !== i))} aria-label="Remove ticket type">✕</button> : <span />}
          </div>
        ))}
        {tiers.length < 8 && <div><button type="button" className="btn ghost" onClick={() => setTiers((x) => [...x, { name: "", price: "", quantity: "" }])}>Add another ticket type</button></div>}
        <p className="small mut" style={{ margin: 0 }}>If you sell out: <b>{naira(potential)}</b> in ticket sales, paid to you. Buyers pay a separate service fee to Flenjo ({feePercent > 0 ? `${feePercent}% + ${naira(feeFlat)}` : naira(feeFlat)} per ticket), so your prices stay as you set them.</p>
      </div>

      <div className="panel" style={{ display: "grid", gap: 12 }}>
        <b style={{ fontSize: 18 }}>3. Where should we pay you?</b>
        <p className="small mut" style={{ margin: 0 }}>Buyers pay Flenjo by bank transfer and we check every payment. We pay your ticket sales into this account. Use an account in your own or your company&apos;s name.</p>
        <PayoutFields bank={payout.bank} name={payout.name} number={payout.number} />
        {payout.number && <label className="row" style={{ gap: 8 }}><input type="checkbox" name="save_default" style={{ width: "auto" }} /> Make this my default payout account</label>}
      </div>

      <label className="row" style={{ gap: 8, alignItems: "flex-start" }}><input type="checkbox" name="agree" required style={{ width: "auto", marginTop: 4 }} />
        <span className="small">I run this event and the details are true. I agree to the <a href="/terms#hosts" target="_blank">host terms</a>, including looking after refunds if the event is cancelled.</span></label>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy} style={{ minHeight: 54 }}>{busy ? "Sending…" : "Request my checkout"}</button>
    </form>
  );
}
