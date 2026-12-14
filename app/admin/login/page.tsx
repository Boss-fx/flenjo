"use client";
import { useState } from "react";
export default function Login() {
  const [err, setErr] = useState("");
  async function go(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: new FormData(ev.currentTarget).get("p") }) });
    if (res.ok) location.href = "/admin"; else setErr((await res.json().catch(() => ({}))).error || "Login failed.");
  }
  return (
    <main className="band"><form onSubmit={go} className="wrap panel" style={{ maxWidth: 420, display: "grid", gap: 12 }}>
      <h1 style={{ fontSize: 28 }}>Organiser login</h1>
      <label>Password<input name="p" type="password" required autoComplete="current-password" /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn">Log in</button>
    </form></main>
  );
}
