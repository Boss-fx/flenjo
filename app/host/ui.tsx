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

export function EditEvent({ id, description, hasFlyer }: { id: string; description: string; hasFlyer: boolean }) {
  const r = useRouter(); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <form className="panel" style={{ display: "grid", gap: 12 }} onSubmit={async (ev) => {
      ev.preventDefault(); setBusy(true); setMsg("");
      const f = new FormData(ev.currentTarget); f.set("action", "edit");
      const err = await post(`/api/host/events/${id}`, f); setBusy(false);
      setMsg(err || "Saved."); if (!err) r.refresh();
    }}>
      <b>Edit event page</b>
      <label>Description<textarea name="description" rows={5} defaultValue={description} maxLength={3000} /></label>
      <label>{hasFlyer ? "Replace flyer" : "Add your flyer"} (JPG, PNG or WebP, under 4 MB)<input type="file" name="flyer" accept="image/jpeg,image/png,image/webp" /></label>
      {hasFlyer && <label className="row" style={{ gap: 8 }}><input type="checkbox" name="remove_flyer" style={{ width: "auto" }} /> Remove my flyer and use the Flenjo cover</label>}
      <p className="small mut" style={{ margin: 0 }}>To change the date, venue, prices or ticket numbers, message the Flenjo team so buyers who already paid are looked after.</p>
      {msg && <p className={msg === "Saved." ? "small" : "err"} style={msg === "Saved." ? { color: "var(--ok)" } : undefined}>{msg}</p>}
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
      {msg && <p className={msg === "Saved." ? "small" : "err"} style={msg === "Saved." ? { color: "var(--ok)" } : undefined}>{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}
