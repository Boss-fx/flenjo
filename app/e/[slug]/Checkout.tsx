"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "../../Measure";

type T = { id: string; name: string; price: number; left: number };
const naira = (n: number) => (n === 0 ? "Free" : "₦" + n.toLocaleString("en-NG"));

export default function Checkout({ eventId, eventName, types, feePercent, feeFlat, bundlePercent, bundleMinQty }:
  { eventId: string; eventName: string; types: T[]; feePercent: number; feeFlat: number; bundlePercent: number; bundleMinQty: number }) {
  const [q, setQ] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();
  const qty = Object.values(q).reduce((a, b) => a + b, 0);
  const gross = types.reduce((a, t) => a + t.price * (q[t.id] || 0), 0);
  // Mirrors bundleDiscount() and fees() in lib/util.ts; the server recalculates the real amounts.
  const discount = gross && bundlePercent > 0 && qty >= bundleMinQty ? Math.round((gross * bundlePercent) / 100) : 0;
  const subtotal = gross - discount;
  const fee = subtotal ? Math.round((subtotal * feePercent) / 100 + feeFlat * qty) : 0;
  const bundleOn = bundlePercent > 0 && types.some((t) => t.price > 0);
  const bump = (t: T, d: number) => {
    if (d > 0 && !qty) track("add_to_cart", { currency: "NGN", value: t.price, items: [{ item_id: t.id, item_name: `${eventName} · ${t.name}`, price: t.price, quantity: 1 }] });
    setQ((p) => ({ ...p, [t.id]: Math.max(0, Math.min(Math.min(10, t.left), (p[t.id] || 0) + d)) }));
  };
  const lines = () => types.filter((t) => q[t.id]).map((t) => ({ item_id: t.id, item_name: `${eventName} · ${t.name}`, price: t.price, quantity: q[t.id] }));
  useEffect(() => { track("view_item", { currency: "NGN", items: [{ item_id: eventId, item_name: eventName }] }); }, [eventId, eventName]);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setErr(""); setBusy(true);
    const f = new FormData(ev.currentTarget);
    const res = await fetch("/api/orders", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ eventId, name: f.get("name"), email: f.get("email"), phone: f.get("phone"),
        items: Object.entries(q).filter(([, n]) => n > 0).map(([id, n]) => ({ ticket_type_id: id, qty: n })) }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(j.error || "Something went wrong. Please try again."); track("checkout_error", { event_name: eventName }); return; }
    track("begin_checkout", { currency: "NGN", value: subtotal + fee, items: lines() });
    router.push(`/order/${j.ref}?t=${j.token}`);
  }

  if (!types.some((t) => t.left > 0)) return <div className="panel"><b>Sold out.</b> Follow us for returned tickets.</div>;
  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12, marginTop: 24 }}>
      <h2 style={{ fontSize: 24 }}>Choose tickets</h2>
      {bundleOn && (
        <div className="panel deal" style={{ background: "var(--soft)", borderColor: "var(--gold)", padding: "12px 16px" }}>
          {discount
            ? <b>Bundle deal applied: {bundlePercent}% off your tickets.</b>
            : <><b>Bundle deal:</b> book {bundleMinQty} or more tickets in one payment and get {bundlePercent}% off.</>}
        </div>
      )}
      {types.map((t) => (
        <div className="tier" key={t.id} style={{ opacity: t.left ? 1 : 0.5 }}>
          <div><b>{t.name}</b><div className="small mut">{naira(t.price)} · {t.left === 0 ? "Sold out" : t.left < 15 ? `Only ${t.left} left` : "Available"}</div></div>
          {t.left > 0 && <div className="step"><button type="button" onClick={() => bump(t, -1)} aria-label="Fewer">−</button><b style={{ width: 24, textAlign: "center" }}>{q[t.id] || 0}</b><button type="button" onClick={() => bump(t, 1)} aria-label="More">+</button></div>}
        </div>
      ))}
      {qty > 0 && (<>
        <h2 style={{ fontSize: 24, marginTop: 12 }}>Your details</h2>
        <label>Full name<input name="name" required autoComplete="name" /></label>
        <label>Email (tickets are sent here)<input name="email" type="email" required autoComplete="email" /></label>
        <label>Phone / WhatsApp<input name="phone" type="tel" required autoComplete="tel" placeholder="0801 234 5678" /></label>
        <div className="panel">
          <div className="row between"><span>Tickets ({qty})</span><b>{naira(gross)}</b></div>
          {discount > 0 && <div className="row between" style={{ color: "var(--ok)" }}><span>Bundle discount ({bundlePercent}%)</span><span>−{naira(discount)}</span></div>}
          <div className="row between mut"><span>Service fee</span><span>{naira(fee)}</span></div>
          <div className="row between" style={{ fontSize: 20, marginTop: 8 }}><b>Total</b><b>{naira(subtotal + fee)}</b></div>
        </div>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy} style={{ minHeight: 54 }}>{busy ? "Holding your tickets…" : "Continue to bank transfer"}</button>
        <p className="small mut">Next you&apos;ll see the account to pay into. Your tickets are held while you transfer. By continuing you agree to our <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>.</p>
      </>)}
    </form>
  );
}
