import { NextResponse } from "next/server";
import { checkPassword, startSession, endSession } from "@/lib/auth";

const tries = new Map<string, { n: number; t: number }>();
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "x";
  const r = tries.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - r.t > 15 * 60e3) { r.n = 0; r.t = Date.now(); }
  if (r.n >= 8) return NextResponse.json({ error: "Too many attempts. Wait 15 minutes." }, { status: 429 });
  const { password, logout } = await req.json().catch(() => ({}));
  if (logout) { await endSession(); return NextResponse.json({ ok: true }); }
  if (typeof password !== "string" || !checkPassword(password)) { r.n++; tries.set(ip, r); return NextResponse.json({ error: "Wrong password." }, { status: 401 }); }
  tries.delete(ip);
  await startSession();
  return NextResponse.json({ ok: true });
}
