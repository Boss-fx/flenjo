"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "../../Measure";

type Bank = { bank: string; name: string; number: string };
const naira = (n: number) => "₦" + n.toLocaleString("en-NG");

function Copy({ label, value, copy }: { label: string; value: string; copy?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="bk">
      <span className="small mut">{label}</span><b>{value}</b>
      <button type="button" className="btn ghost" style={{ minHeight: 36, padding: "0 12px", fontSize: 14 }}
        onClick={() => navigator.clipboard?.writeText(copy ?? value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}>
        {done ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export default function PayPanel({ refCode, token, total, bank, claimed, hasReceipt, holdEnds }:
  { refCode: string; token: string; total: number; bank: Bank; claimed: boolean; hasReceipt: boolean; holdEnds: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const router = useRouter();
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(holdEnds).getTime() - Date.now()) / 1000)));
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [holdEnds]);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(ev.currentTarget); f.set("t", token);
    const res = await fetch(`/api/orders/${refCode}/paid`, { method: "POST", body: f });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(j.error || "Something went wrong."); return; }
    if (!claimed) track("add_payment_info", { currency: "NGN", value: total, payment_type: "bank_transfer", transaction_id: refCode });
    router.refresh();
  }

  return (
    <>
      {!claimed && left !== null && (
        <div className="panel" style={{ background: "var(--gold)", color: "#2a0f1f", border: 0, fontWeight: 600 }}>
          {left > 0 ? `Tickets held for you: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}. Transfer and tap the button below before time runs out.` : "Your hold time is up. If you already transferred, tap the button below now."}
        </div>
      )}
      <div className="bank">
        <b style={{ fontSize: 18 }}>Pay by bank transfer</b>
        <p className="small mut" style={{ margin: "4px 0 8px" }}>Send the exact amount from any bank app. Put the reference in the narration or description so we can match it.</p>
        <Copy label="Bank" value={bank.bank} />
        <Copy label="Account name" value={bank.name} />
        <Copy label="Account number" value={bank.number} />
        <Copy label="Amount" value={naira(total)} copy={String(total)} />
        <Copy label="Reference" value={refCode} />
      </div>
      {claimed ? (
        <div className="panel">
          <b>Thanks! We&apos;re checking your payment.</b>
          <p className="mut" style={{ margin: "6px 0 0" }}>Your QR tickets will appear here and arrive by email as soon as it&apos;s confirmed, usually within 30 minutes between 8am and 10pm. This page updates by itself.{hasReceipt ? " We have your receipt." : ""}</p>
        </div>
      ) : null}
      <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
        <label>{claimed ? "Add or replace your receipt" : "Upload your transfer receipt (helps us confirm faster)"}
          <input type="file" name="receipt" accept="image/*,application/pdf" />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy} style={{ minHeight: 54 }}>{busy ? "Sending…" : claimed ? "Update receipt" : `I've sent ${naira(total)}`}</button>
      </form>
    </>
  );
}
