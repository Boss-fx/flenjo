"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "../../Measure";

type T = { id: string; name: string; price: number; left: number };
export type Extra = { id: string; title: string; when: string; types: T[] };
const naira = (n: number) => (n === 0 ? "Free" : "₦" + n.toLocaleString("en-NG"));

export default function Checkout({ eventId, eventName, types, extras = [], feePercent, feeFlat, bundlePercent, bundleMinQty, multiEventPercent, maxTickets = 10 }: {
  eventId: string; eventName: string; types: T[]; extras?: Extra[]; feePercent: number; feeFlat: number;
  bundlePercent: number; bundleMinQty: number; multiEventPercent: number; maxTickets?: number;
}) {
  const [q, setQ] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shownAt] = useState(() => Date.now());
  const router = useRouter();

  // Every ticket type on offer, with the event it belongs to.
  const all = [
    ...types.map((t) => ({ ...t, eventId, eventName })),
    ...extras.flatMap((x) => x.types.map((t) => ({ ...t, eventId: x.id, eventName: x.title }))),
  ];
  const chosen = all.filter((t) => q[t.id]);
  const qty = chosen.reduce((a, t) => a + q[t.id], 0);
  const gross = chosen.reduce((a, t) => a + t.price * q[t.id], 0);
  const eventsChosen = new Set(chosen.map((t) => t.eventId)).size;
  // Mirrors orderDiscount() and fees() in lib/util.ts; the server recalculates the real amounts.
  const multiPct = eventsChosen >= 2 && multiEventPercent > 0 ? multiEventPercent : 0;
  const bundlePct = qty >= bundleMinQty && bundlePercent > 0 ? bundlePercent : 0;
  const pct = gross ? Math.max(multiPct, bundlePct) : 0;
  const discount = Math.round((gross * pct) / 100);
  const subtotal = gross - discount;
  const fee = subtotal ? Math.round((subtotal * feePercent) / 100 + feeFlat * qty) : 0;
  const paid = all.some((t) => t.price > 0);
  const extrasOpen = extras.filter((x) => x.types.some((t) => t.left > 0));

  const bump = (t: (typeof all)[number], d: number) => {
    if (d > 0 && qty >= maxTickets) return;
    if (d > 0 && !q[t.id]) track("add_to_cart", { currency: "NGN", value: t.price, items: [{ item_id: t.id, item_name: `${t.eventName} · ${t.name}`, price: t.price, quantity: 1 }] });
    setQ((p) => ({ ...p, [t.id]: Math.max(0, Math.min(Math.min(10, t.left), (p[t.id] || 0) + d)) }));
  };
  const lines = () => chosen.map((t) => ({ item_id: t.id, item_name: `${t.eventName} · ${t.name}`, price: t.price, quantity: q[t.id] }));
  useEffect(() => { track("view_item", { currency: "NGN", items: [{ item_id: eventId, item_name: eventName }] }); }, [eventId, eventName]);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setErr(""); setBusy(true);
    const f = new FormData(ev.currentTarget);
    const res = await fetch("/api/orders", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ eventId, name: f.get("name"), email: f.get("email"), phone: f.get("phone"), company: f.get("company"), ms: Date.now() - shownAt,
        items: Object.entries(q).filter(([, n]) => n > 0).map(([id, n]) => ({ ticket_type_id: id, qty: n })) }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(j.error || "Something went wrong. Please try again."); track("checkout_error", { event_name: eventName }); return; }
    track("begin_checkout", { currency: "NGN", value: subtotal + fee, events: eventsChosen, items: lines() });
    router.push(`/order/${j.ref}?t=${j.token}`);
  }

  const tier = (t: (typeof all)[number]) => (
    <div className="tier" key={t.id} style={{ opacity: t.left ? 1 : 0.5 }}>
      <div><b>{t.name}</b><div className="small mut">{naira(t.price)} · {t.left === 0 ? "Sold out" : t.left < 15 ? `Only ${t.left} left` : "Available"}</div></div>
      {t.left > 0 && <div className="step"><button type="button" onClick={() => bump(t, -1)} aria-label="Fewer">−</button><b style={{ width: 24, textAlign: "center" }}>{q[t.id] || 0}</b><button type="button" onClick={() => bump(t, 1)} aria-label="More">+</button></div>}
    </div>
  );

  const dealsOn = bundlePercent > 0 || (multiEventPercent > 0 && extrasOpen.length > 0);
  const deal = !paid || (!dealsOn && !pct) ? null : multiPct && pct === multiPct
    ? <b>Multi-event deal applied: {multiEventPercent}% off your tickets.</b>
    : pct
      ? <><b>Bundle deal applied: {bundlePercent}% off.</b>{extrasOpen.length > 0 && multiEventPercent > bundlePercent && <> Add tickets for another upcoming event below to get {multiEventPercent}% off.</>}</>
      : <><b>Save when you book together:</b> {bundlePercent > 0 && <>{bundlePercent}% off for {bundleMinQty} or more tickets in one payment</>}{bundlePercent > 0 && multiEventPercent > 0 && extrasOpen.length > 0 && ", or "}{multiEventPercent > 0 && extrasOpen.length > 0 && <>{multiEventPercent}% off when you add another upcoming event</>}.</>;

  if (!types.some((t) => t.left > 0)) return <div className="panel"><b>Sold out.</b> Follow us for returned tickets.</div>;
  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12, marginTop: 24 }}>
      <h2 style={{ fontSize: 24 }}>Choose tickets</h2>
      {deal && <div className="panel deal" style={{ background: "var(--soft)", borderColor: "var(--gold)", padding: "12px 16px" }}>{deal}</div>}
      {all.filter((t) => t.eventId === eventId).map(tier)}

      {extrasOpen.length > 0 && multiEventPercent > 0 && (
        <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
          <h3 style={{ fontSize: 20 }}>Add another upcoming event, save {multiEventPercent}%</h3>
          <p className="small mut" style={{ margin: 0 }}>Pay for two or more events in one transfer and get {multiEventPercent}% off all your tickets.</p>
          {extrasOpen.map((x) => {
            const picked = x.types.reduce((a, t) => a + (q[t.id] || 0), 0);
            return (
              <details key={x.id} className="panel" style={{ padding: "12px 16px" }} open={picked > 0}>
                <summary style={{ cursor: "pointer" }}><b>{x.title}</b> <span className="small mut">· {x.when}{picked ? ` · ${picked} added` : ""}</span></summary>
                <div style={{ display: "grid", gap: 8, marginTop: 10 }}>{all.filter((t) => t.eventId === x.id).map(tier)}</div>
              </details>
            );
          })}
        </div>
      )}

      {qty > 0 && (<>
        <h2 style={{ fontSize: 24, marginTop: 12 }}>Your details</h2>
        <label>Full name<input name="name" required autoComplete="name" /></label>
        <label>Email (tickets are sent here)<input name="email" type="email" required autoComplete="email" /></label>
        <label>Phone / WhatsApp<input name="phone" type="tel" required autoComplete="tel" placeholder="0801 234 5678" /></label>
        {/* Hidden from people; bots that fill every field get turned away. */}
        <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
        <div className="panel">
          {eventsChosen > 1 && chosen.map((t) => <div key={t.id} className="row between small mut"><span>{q[t.id]} × {t.name} · {t.eventName}</span><span>{naira(t.price * q[t.id])}</span></div>)}
          {qty >= maxTickets && <div className="small mut">That&apos;s the most tickets for one order ({maxTickets}).</div>}
          <div className="row between"><span>Tickets ({qty}{eventsChosen > 1 ? `, ${eventsChosen} events` : ""})</span><b>{naira(gross)}</b></div>
          {discount > 0 && <div className="row between" style={{ color: "var(--ok)" }}><span>{pct === multiPct && multiPct ? "Multi-event discount" : "Bundle discount"} ({pct}%)</span><span>−{naira(discount)}</span></div>}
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
