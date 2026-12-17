import { NextResponse } from "next/server";
import { db, HostRow } from "@/lib/db";
import { hostFromLink, startHostSession } from "@/lib/hostAuth";
import { emailSignIn } from "@/lib/hosts";
import { config } from "@/lib/config";

/** Opening the emailed link signs the host in. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = hostFromLink(u.searchParams.get("k"));
  const next = u.searchParams.get("next") || "";
  if (!id) return NextResponse.redirect(`${config.siteUrl()}/host?expired=1`);
  await startHostSession(id);
  return NextResponse.redirect(`${config.siteUrl()}${/^\/host(\/[\w\-/]*)?$/.test(next) ? next : "/host/dashboard"}`);
}

/**
 * Sign in or create a host account. Always answers the same way, so nobody can
 * learn which emails have accounts: the link goes to the inbox either way.
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  if (String(b.company || "").trim() || !(Number(b.ms) >= 1500)) return NextResponse.json({ ok: true });
  const s = db();
  const { data: found } = await s.from("hosts").select("*").eq("email", email).maybeSingle<HostRow>();
  if (found) { await emailSignIn(found, false); return NextResponse.json({ ok: true }); }
  if (b.mode !== "signup") return NextResponse.json({ ok: true });
  const name = String(b.name || "").trim().slice(0, 120), phone = String(b.phone || "").trim().slice(0, 30), brand = String(b.brand || "").trim().slice(0, 120);
  if (!name || phone.replace(/\D/g, "").length < 10) return NextResponse.json({ error: "Please add your name and phone number." }, { status: 400 });
  const { data: made } = await s.from("hosts").insert({ email, name, phone, brand }).select("*").single<HostRow>();
  if (made) await emailSignIn(made, true);
  return NextResponse.json({ ok: true });
}
