"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const CATS = ["Music", "Comedy", "Tech", "Food & drink", "Sports", "Art", "Parties"];
export default function NewEvent() {
  const [tiers, setTiers] = useState([{ name: "Regular", price: "5000", quantity: "100" }]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const r = useRouter();
  const set = (i: number, k: "name" | "price" | "quantity", v: string) => setTiers((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  async function save(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setBusy(true); setErr("");
    const f = Object.fromEntries(new FormData(ev.currentTarget));
    const res = await fetch("/api/admin/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, tiers }) });
    const j = await res.json().catch(() => ({})); setBusy(false);
    if (!res.ok) setErr(j.error || "Failed."); else { (ev.target as HTMLFormElement).reset(); r.refresh(); }
  }
  return (
    <form onSubmit={save} className="panel" style={{ display: "grid", gap: 12, maxWidth: 720 }}>
      <h2 style={{ fontSize: 24 }}>Create an event</h2>
      <label>Title<input name="title" required /></label>
      <label>Description<textarea name="description" rows={4} /></label>
      <label>Flyer image link (optional, https://…)<input name="image_url" type="url" placeholder="https://…/flyer.jpg" /></label>
      <div className="row"><label style={{ flex: 1 }}>Venue<input name="venue" required /></label><label style={{ flex: 1 }}>City<input name="city" required defaultValue="Lagos" /></label></div>
      <div className="row"><label style={{ flex: 1 }}>Date<input name="date" type="date" required /></label><label style={{ flex: 1 }}>Start time (WAT)<input name="time" type="time" defaultValue="19:00" /></label>
        <label style={{ flex: 1 }}>Category<select name="category">{CATS.map((c) => <option key={c}>{c}</option>)}</select></label></div>
      <b>Ticket types</b>
      {tiers.map((t, i) => (
        <div className="row" key={i}>
          <input aria-label="Name" value={t.name} onChange={(e) => set(i, "name", e.target.value)} style={{ flex: 2 }} placeholder="Name, e.g. VIP" />
          <input aria-label="Price in naira" value={t.price} onChange={(e) => set(i, "price", e.target.value)} style={{ flex: 1 }} inputMode="numeric" placeholder="Price ₦" />
          <input aria-label="Quantity" value={t.quantity} onChange={(e) => set(i, "quantity", e.target.value)} style={{ flex: 1 }} inputMode="numeric" placeholder="Qty" />
          {tiers.length > 1 && <button type="button" className="btn ghost" onClick={() => setTiers((x) => x.filter((_, j) => j !== i))}>Remove</button>}
        </div>))}
      <button type="button" className="btn ghost" onClick={() => setTiers((x) => [...x, { name: "", price: "", quantity: "" }])}>Add ticket type</button>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Publish event"}</button>
    </form>
  );
}
