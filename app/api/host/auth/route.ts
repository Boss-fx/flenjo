import { NextResponse } from "next/server";
import { db, HostRow } from "@/lib/db";
import { hostFromLink, startHostSession } from "@/lib/hostAuth";
import { emailPasswordReset } from "@/lib/hosts";
import { checkPassword, hashPassword, passwordProblem } from "@/lib/password";
import { config } from "@/lib/config";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Opening a password-reset link signs the host in and takes them to set a new password. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = hostFromLink(u.searchParams.get("k"));
  const next = u.searchParams.get("next") || "";
  if (!id) return NextResponse.redirect(`${config.siteUrl()}/host?expired=1`);
  await startHostSession(id);
  return NextResponse.redirect(`${config.siteUrl()}${/^\/host(\/[\w\-/]*)?$/.test(next) ? next : "/host/dashboard"}`);
}

/** Host accounts use email and password; email is only sent when a host asks to reset their password. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const password = String(b.password || "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad("Please enter a valid email.");
  if (String(b.company || "").trim()) return NextResponse.json({ ok: true }); // bot trap
  const s = db();
  const { data: found } = await s.from("hosts").select("*").eq("email", email).maybeSingle<HostRow>();

  if (b.mode === "reset") {
    if (found) await emailPasswordReset(found);
    return NextResponse.json({ ok: true }); // same answer either way
  }

  if (b.mode === "signup") {
    const name = String(b.name || "").trim().slice(0, 120), phone = String(b.phone || "").trim().slice(0, 30), brand = String(b.brand || "").trim().slice(0, 120);
    if (!name || phone.replace(/\D/g, "").length < 10) return bad("Please add your name and phone number.");
    const problem = passwordProblem(password);
    if (problem) return bad(problem);
    if (found?.password_hash) return bad("There's already a host account for this email. Sign in instead.", 409);
    const password_hash = await hashPassword(password);
    // An earlier account made with an emailed link (no password yet) is claimed by setting one.
    const { data: host, error } = found
      ? await s.from("hosts").update({ name, phone, brand, password_hash }).eq("id", found.id).select("*").single<HostRow>()
      : await s.from("hosts").insert({ email, name, phone, brand, password_hash }).select("*").single<HostRow>();
    if (error || !host) return bad("We couldn't create your account. Please try again.", 500);
    await startHostSession(host.id);
    return NextResponse.json({ ok: true });
  }

  // Sign in
  const ok = !!found?.password_hash && (await checkPassword(password, found.password_hash));
  if (!ok) { await new Promise((r) => setTimeout(r, 400)); return bad("That email and password don't match. Try again, or reset your password.", 401); }
  await startHostSession(found!.id);
  return NextResponse.json({ ok: true });
}
