"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Decide({ refCode, phone, name }: { refCode: string; phone: string; name: string }) {
  const [state, setState] = useState<"" | "busy" | "done">("");
  const [msg, setMsg] = useState("");
  const [wa, setWa] = useState("");
  const router = useRouter();
  async function act(kind: "confirm" | "reject") {
    if (kind === "reject" && !confirm(`Mark ${refCode} as not received? The held tickets go back on sale.`)) return;
    setState("busy");
    const res = await fetch(`/api/admin/orders/${refCode}/${kind}`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setState(""); setMsg(j.error || "Failed."); return; }
    setState("done");
    if (kind === "confirm") {
      setMsg(j.emailed ? "Confirmed. Tickets emailed." : "Confirmed. Email not sent (check Brevo settings); send the WhatsApp link.");
      setWa(j.whatsapp);
    } else { setMsg("Marked as not received."); setTimeout(() => router.refresh(), 800); }
  }
  if (state === "done") return (
    <div className="row"><b style={{ color: "var(--ok)" }}>{msg}</b>
      {wa && <a className="btn" href={wa} target="_blank" rel="noreferrer">Send tickets to {name.split(" ")[0]} on WhatsApp</a>}
      <button className="btn ghost" onClick={() => router.refresh()}>Done</button></div>
  );
  return (
    <div className="row">
      <button className="btn" disabled={state === "busy"} onClick={() => act("confirm")}>Payment received: send tickets</button>
      <button className="btn ghost" disabled={state === "busy"} onClick={() => act("reject")}>Not received</button>
      {msg && <span className="err">{msg}</span>}
      <span className="small mut" hidden>{phone}</span>
    </div>
  );
}
