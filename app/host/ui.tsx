"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export const BANKS = ["Access Bank", "Citibank", "Ecobank", "Fidelity Bank", "First Bank", "FCMB", "Globus Bank", "GTBank", "Jaiz Bank", "Keystone Bank", "Kuda Microfinance Bank",
  "Moniepoint Microfinance Bank", "OPay", "PalmPay", "Parallex Bank", "Polaris Bank", "Providus Bank", "Stanbic IBTC", "Standard Chartered", "Sterling Bank", "SunTrust Bank",
  "Titan Trust Bank", "Union Bank", "UBA", "Unity Bank", "Wema Bank", "Zenith Bank"];

/** Bank, account name and account number fields, shared by account settings and the checkout request. */
export function PayoutFields({ bank = "", name = "", number = "" }: { bank?: string; name?: string; number?: string }) {
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
      <label>Bank<input name="payout_bank" list="fj-banks" required defaultValue={bank} placeholder="e.g. GTBank" autoComplete="off" /></label>
      <datalist id="fj-banks">{BANKS.map((b) => <option key={b} value={b} />)}</datalist>
      <label>Account name<input name="payout_name" required defaultValue={name} placeholder="As shown by your bank" autoComplete="off" /></label>
      <label>Account number<input name="payout_number" required defaultValue={number} inputMode="numeric" pattern="\d{10}" maxLength={10} placeholder="10 digits" autoComplete="off" /></label>
    </div>
  );
}

export function HostNav({ here, brand }: { here: string; brand: string }) {
  const r = useRouter();
  const L = (href: string, label: string) => <Link href={href} className={`btn ${here === href ? "" : "ghost"}`}>{label}</Link>;
  return (
    <div className="row between" style={{ marginBottom: 20 }}>
      <div className="row">{L("/host/dashboard", "My events")}{L("/host/new", "Request a checkout")}{L("/host/account", "Account")}</div>
      <div className="row small mut"><span>{brand}</span>
        <button className="btn ghost" style={{ minHeight: 36 }} onClick={async () => { await fetch("/api/host/logout", { method: "POST" }); r.push("/host"); }}>Sign out</button></div>
    </div>
  );
}

export function CopyLink({ url, label = "Copy link" }: { url: string; label?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(url).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}>{done ? "Copied" : label}</button>;
}

async function post(url: string, f: FormData) {
  const res = await fetch(url, { method: "POST", body: f }).catch(() => null);
  const j = res ? await res.json().catch(() => ({})) : {};
  return res?.ok ? "" : j.error || "Something went wrong. Try again.";
}

export function PauseButton({ id, paused }: { id: string; paused: boolean }) {
  const r = useRouter(); const [busy, setBusy] = useState(false);
  return <button className="btn ghost" disabled={busy} onClick={async () => {
    if (!paused && !confirm("Pause ticket sales? Your checkout page stays up but nobody can buy until you resume.")) return;
    setBusy(true); const f = new FormData(); f.set("action", paused ? "resume" : "pause"); await post(`/api/host/events/${id}`, f); setBusy(false); r.refresh();
  }}>{paused ? "Resume sales" : "Pause sales"}</button>;
}

export type EditableEvent = {
  id: string; title: string; date: string; time: string; venue: string; city: string; category: string; description: string; hasFlyer: boolean; live: boolean;
  tiers: { id: string; name: string; price: number; quantity: number; sold: number }[];
};
type TierRow = { id?: string; name: string; price: string; quantity: string; sold: number };

/** Everything a host can change on their own event, no approval needed. */
export function EditEvent({ ev, categories }: { ev: EditableEvent; categories: string[] }) {
  const r = useRouter(); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [tiers, setTiers] = useState<TierRow[]>(ev.tiers.map((t) => ({ id: t.id, name: t.name, price: String(t.price), quantity: String(t.quantity), sold: t.sold })));
  const set = (i: number, k: "name" | "price" | "quantity", v: string) => setTiers((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <form className="panel" id="edit" style={{ display: "grid", gap: 12, scrollMarginTop: 80 }} onSubmit={async (e) => {
      e.preventDefault(); setMsg("");
      const f = new FormData(e.currentTarget);
      const moved = f.get("date") !== ev.date || f.get("time") !== ev.time || f.get("venue") !== ev.venue || f.get("city") !== ev.city;
      if (moved && ev.live && ev.tiers.some((t) => t.sold > 0) && !confirm("You're changing the date, time or venue. Everyone who already has a ticket will get an email about it. Continue?")) return;
      setBusy(true);
      f.set("action", "edit");
      f.set("tiers", JSON.stringify(tiers.map((t) => ({ id: t.id, name: t.name, price: Number(t.price || 0), quantity: Number(t.quantity || 0) }))));
      const res = await fetch(`/api/host/events/${ev.id}`, { method: "POST", body: f }).catch(() => null);
      const j = res ? await res.json().catch(() => ({})) : {};
      setBusy(false);
      if (!res?.ok) { setMsg(j.error || "Something went wrong. Try again."); return; }
      setMsg(j.notified ? `Saved. We emailed ${j.notified} ticket holder${j.notified === 1 ? "" : "s"} about the change.` : "Saved.");
      r.refresh();
    }}>
      <b style={{ fontSize: 18 }}>Edit your event</b>
      <p className="small mut" style={{ margin: 0 }}>Changes go live straight away. If you change the date, time or venue, everyone who already has a ticket gets an email.</p>
      <label>Event name<input name="title" required maxLength={120} defaultValue={ev.title} /></label>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
        <label>Date<input name="date" type="date" required defaultValue={ev.date} /></label>
        <label>Start time (Lagos)<input name="time" type="time" required defaultValue={ev.time} /></label>
        <label>Category<select name="category" defaultValue={ev.category}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <label>Venue<input name="venue" required maxLength={120} defaultValue={ev.venue} /></label>
        <label>City<input name="city" required maxLength={60} defaultValue={ev.city} /></label>
      </div>
      <label>Description<textarea name="description" rows={5} defaultValue={ev.description} maxLength={3000} /></label>
      <label>{ev.hasFlyer ? "Replace flyer" : "Add your flyer"} (JPG, PNG or WebP, under 4 MB)<input type="file" name="flyer" accept="image/jpeg,image/png,image/webp" /></label>
      {ev.hasFlyer && <label className="row" style={{ gap: 8 }}><input type="checkbox" name="remove_flyer" style={{ width: "auto" }} /> Remove my flyer and use the Flenjo cover</label>}

      <b style={{ marginTop: 6 }}>Tickets</b>
      {tiers.map((t, i) => (
        <div key={t.id || `new-${i}`} style={{ display: "grid", gap: 8, gridTemplateColumns: "2fr 1fr 1fr auto", alignItems: "end" }}>
          <label>Ticket name<input value={t.name} onChange={(e) => set(i, "name", e.target.value)} required maxLength={40} /></label>
          <label>Price ₦<input value={t.price} onChange={(e) => set(i, "price", e.target.value.replace(/\D/g, ""))} required inputMode="numeric" /></label>
          <label>How many{t.sold > 0 && <span className="small mut"> ({t.sold} sold)</span>}<input value={t.quantity} onChange={(e) => set(i, "quantity", e.target.value.replace(/\D/g, ""))} required inputMode="numeric" /></label>
          {t.sold === 0 && tiers.length > 1 ? <button type="button" className="btn ghost" onClick={() => setTiers((x) => x.filter((_, j) => j !== i))} aria-label={`Remove ${t.name || "ticket type"}`}>✕</button> : <span />}
        </div>
      ))}
      {tiers.length < 12 && <div><button type="button" className="btn ghost" onClick={() => setTiers((x) => [...x, { name: "", price: "", quantity: "", sold: 0 }])}>Add a ticket type</button></div>}
      <p className="small mut" style={{ margin: 0 }}>New prices apply to new orders; buyers who already paid keep their tickets. To stop selling a ticket type, set &ldquo;How many&rdquo; to the number already sold. Payments and your payout stay with Flenjo.</p>
      {msg && <p className={msg.startsWith("Saved") ? "small" : "err"} style={msg.startsWith("Saved") ? { color: "var(--ok)" } : undefined}>{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

export function AccountForm({ host }: { host: { name: string; brand: string; phone: string; email: string; payout_bank: string; payout_name: string; payout_number: string } }) {
  const r = useRouter(); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <form className="panel" style={{ display: "grid", gap: 12 }} onSubmit={async (ev) => {
      ev.preventDefault(); setBusy(true); setMsg("");
      const err = await post("/api/host/account", new FormData(ev.currentTarget)); setBusy(false);
      setMsg(err || "Saved."); if (!err) r.refresh();
    }}>
      <b>Your details</b>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <label>Your name<input name="name" required defaultValue={host.name} autoComplete="name" /></label>
        <label>Brand or company<input name="brand" defaultValue={host.brand} autoComplete="organization" /></label>
        <label>Phone / WhatsApp<input name="phone" required defaultValue={host.phone} autoComplete="tel" /></label>
        <label>Email<input value={host.email} disabled /></label>
      </div>
      <b style={{ marginTop: 8 }}>Default payout account</b>
      <p className="small mut" style={{ margin: 0 }}>Where Flenjo pays your ticket sales. New checkout requests start with this account; events you&apos;ve already requested keep the account you chose for them.</p>
      <PayoutFields bank={host.payout_bank} name={host.payout_name} number={host.payout_number} />
      <b style={{ marginTop: 8 }}>Change password</b>
      <label>New password (leave blank to keep your current one)<input name="new_password" type="password" minLength={8} autoComplete="new-password" /></label>
      {msg && <p className={msg === "Saved." ? "small" : "err"} style={msg === "Saved." ? { color: "var(--ok)" } : undefined}>{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}
