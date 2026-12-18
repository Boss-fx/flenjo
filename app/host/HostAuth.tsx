"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Mode = "signup" | "signin" | "reset";

/** Host accounts: email and password. Email is only sent when a host asks to reset their password. */
export default function HostAuth({ startOn = "signup" }: { startOn?: Mode }) {
  const [mode, setMode] = useState<Mode>(startOn);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState("");
  const [show, setShow] = useState(false);
  const r = useRouter();
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setBusy(true); setErr("");
    const f = Object.fromEntries(new FormData(ev.currentTarget).entries());
    const res = await fetch("/api/host/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, mode }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) { setErr(j.error || "That didn't work. Check your connection and try again."); return; }
    if (mode === "reset") { setSent(String(f.email)); return; }
    r.push(mode === "signup" ? "/host/new" : "/host/dashboard"); r.refresh();
  }
  const tab = (m: Mode, label: string) => <button type="button" className={`btn ${mode === m ? "" : "ghost"}`} onClick={() => { setMode(m); setErr(""); setSent(""); }}>{label}</button>;
  if (sent) return (
    <div className="panel">
      <b>Check your email</b>
      <p className="mut" style={{ margin: "6px 0 0" }}>If there&apos;s a host account for <b>{sent}</b>, we&apos;ve sent a link to set a new password. It works for 30 minutes. Not there? Check spam.</p>
      <div className="row" style={{ marginTop: 10 }}>{tab("signin", "Back to sign in")}</div>
    </div>
  );
  return (
    <form onSubmit={submit} className="panel" style={{ display: "grid", gap: 12 }}>
      <div className="row">{tab("signup", "Create host account")}{tab("signin", "Sign in")}</div>
      {mode === "reset" && <p className="mut" style={{ margin: 0 }}>Enter your account email and we&apos;ll send you a link to set a new password.</p>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      {mode !== "reset" && (
        <label>Password{mode === "signup" && <span className="small mut"> (at least 8 characters)</span>}
          <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
            <input name="password" type={show ? "text" : "password"} required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} style={{ flex: 1 }} />
            <button type="button" className="btn ghost" style={{ minHeight: 40 }} onClick={() => setShow((x) => !x)}>{show ? "Hide" : "Show"}</button>
          </div>
        </label>
      )}
      {mode === "signup" && (<>
        <label>Your name<input name="name" required autoComplete="name" /></label>
        <label>Brand or company (optional)<input name="brand" autoComplete="organization" /></label>
        <label>Phone / WhatsApp<input name="phone" type="tel" required autoComplete="tel" placeholder="0801 234 5678" /></label>
      </>)}
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy} style={{ minHeight: 52 }}>{busy ? "One moment…" : mode === "signup" ? "Create my host account" : mode === "signin" ? "Sign in" : "Email me a reset link"}</button>
      {mode === "signin" && <button type="button" onClick={() => { setMode("reset"); setErr(""); }} style={{ background: "none", border: 0, padding: 0, color: "var(--berry)", textDecoration: "underline", cursor: "pointer", font: "inherit", justifySelf: "start" }}>Forgot your password?</button>}
      {mode === "signup" && <p className="small mut" style={{ margin: 0 }}>By creating an account you agree to our <a href="/terms#hosts" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>.</p>}
    </form>
  );
}
