"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function send(body: object) {
  const res = await fetch("/api/admin/listings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  return res.ok ? "" : j.error || "Failed.";
}

export function ReviewButtons({ id }: { id: string }) {
  const r = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const act = async (action: "approve" | "reject") => {
    let note = "";
    if (action === "reject") { const n = prompt("Why can't we approve it? (sent to the host)"); if (n === null) return; note = n; }
    else if (!confirm("Approve and publish this checkout? The host gets an email that they're live.")) return;
    setBusy(true); const e = await send({ id, action, note }); setBusy(false); if (e) setErr(e); else r.refresh();
  };
  return <div className="row"><button className="btn" disabled={busy} onClick={() => act("approve")}>Approve and publish</button><button className="btn ghost" disabled={busy} onClick={() => act("reject")}>Decline</button>{err && <span className="err">{err}</span>}</div>;
}

export function PayoutButton({ id, due }: { id: string; due: number }) {
  const r = useRouter(); const [busy, setBusy] = useState(false);
  return <button className="btn ghost" disabled={busy || due <= 0} onClick={async () => {
    const v = prompt("Amount you've sent to the host (₦):", String(due)); if (!v) return;
    setBusy(true); const e = await send({ id, action: "payout", amount: Number(v.replace(/\D/g, "")) }); setBusy(false); if (e) alert(e); else r.refresh();
  }}>Record payout sent</button>;
}
