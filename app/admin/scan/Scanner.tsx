"use client";
import { useEffect, useRef, useState } from "react";

type R = { result: "ok" | "used" | "invalid"; message: string; name?: string; type?: string; event?: string };
const COLORS = { ok: "#0b5d2a", used: "#9a6700", invalid: "#9b1c08" };

/** Door scanner. Admin uses /api/admin/checkin; a host passes their own endpoint and dashboard token. */
export default function Scanner({ endpoint = "/api/admin/checkin", token }: { endpoint?: string; token?: string }) {
  const [res, setRes] = useState<R | null>(null);
  const [manual, setManual] = useState("");
  const busy = useRef(false);
  const last = useRef({ code: "", at: 0 });

  async function check(code: string) {
    if (busy.current) return;
    if (code === last.current.code && Date.now() - last.current.at < 4000) return; // same code still in view
    busy.current = true; last.current = { code, at: Date.now() };
    const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, t: token }) });
    setRes(await r.json().catch(() => ({ result: "invalid", message: "Network error, try again" })));
    navigator.vibrate?.(200);
    busy.current = false;
  }

  useEffect(() => {
    let stop: (() => void) | undefined;
    import("html5-qrcode").then(({ Html5Qrcode }) => {
      const q = new Html5Qrcode("reader");
      q.start({ facingMode: "environment" }, { fps: 10, qrbox: 240 }, (text) => check(text), () => {})
        .then(() => { stop = () => { q.stop().catch(() => {}); }; })
        .catch(() => setRes({ result: "invalid", message: "Camera blocked. Allow camera access, or type codes below." }));
    });
    return () => stop?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div id="reader" style={{ width: "100%", borderRadius: 16, overflow: "hidden", background: "#000", minHeight: 260 }} />
      {res && (
        <div className="panel" style={{ background: COLORS[res.result], color: "#fff", border: 0 }}>
          <b style={{ fontSize: 22 }}>{res.result === "ok" ? "✓ " : "✗ "}{res.message}</b>
          {res.name && <div>{res.name} · {res.type} · {res.event}</div>}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { last.current.code = ""; check(manual.trim()); setManual(""); } }} className="row">
        <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Or type the ticket code" aria-label="Ticket code" style={{ flex: 1 }} />
        <button className="btn">Check</button>
      </form>
    </div>
  );
}
