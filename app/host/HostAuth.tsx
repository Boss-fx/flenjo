"use client";
import { useState } from "react";

/** Sign in or create a host account. Either way the host gets a one-tap link by email. */
export default function HostAuth({ startOn = "signin" }: { startOn?: "signin" | "signup" }) {
  const [mode, setMode] = useState<"signin" | "signup">(startOn);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [err, setErr] = useState("");
  const [email, setEmail] = useState("");
  const [shownAt] = useState(() => Date.now());
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setState("busy"); setErr("");
    const f = Object.fromEntries(new FormData(ev.currentTarget).entries());
    const res = await fetch("/api/host/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, mode, ms: Date.now() - shownAt }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) { setEmail(String(f.email)); setState("sent"); } else { setErr(j.error || "That didn't work. Try again."); setState("idle"); }
  }
  if (state === "sent") return (
    <div className="panel">
      <b>Check your email</b>
      <p className="mut" style={{ margin: "6px 0 0" }}>{mode === "signup" ? "If this is a new account, we've created it and sent" : "If there's a host account for this email, we've sent"} a sign-in link to <b>{email}</b>. It works for 30 minutes. Not there? Check spam, or <button className="linkish" onClick={() => setState("idle")} style={{ background: "none", border: 0, padding: 0, color: "var(--berry)", textDecoration: "underline", cursor: "pointer", font: "inherit" }}>try again</button>.</p>
    </div>
  );
  return (
    <form onSubmit={submit} className="panel" style={{ display: "grid", gap: 12 }}>
      <div className="row">
        <button type="button" className={`btn ${mode === "signup" ? "" : "ghost"}`} onClick={() => setMode("signup")}>Create host account</button>
        <button type="button" className={`btn ${mode === "signin" ? "" : "ghost"}`} onClick={() => setMode("signin")}>Sign in</button>
      </div>
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      {mode === "signup" && (<>
        <label>Your name<input name="name" required autoComplete="name" /></label>
        <label>Brand or company (optional)<input name="brand" autoComplete="organization" /></label>
        <label>Phone / WhatsApp<input name="phone" type="tel" required autoComplete="tel" placeholder="0801 234 5678" /></label>
      </>)}
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={state === "busy"} style={{ minHeight: 52 }}>{state === "busy" ? "Sending…" : mode === "signup" ? "Create account and email my link" : "Email my sign-in link"}</button>
      <p className="small mut" style={{ margin: 0 }}>No password needed: we email you a link each time you sign in. By creating an account you agree to our <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>.</p>
    </form>
  );
}
