import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentHost } from "@/lib/hostAuth";
import { payoutFrom } from "@/lib/hosts";
import { hashPassword, passwordProblem } from "@/lib/password";

/** Updates the host's profile and default payout account. Existing events keep the account they were requested with. */
export async function POST(req: Request) {
  const h = await currentHost();
  if (!h) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const f = await req.formData().catch(() => null);
  if (!f) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const name = String(f.get("name") || "").trim().slice(0, 120), phone = String(f.get("phone") || "").trim().slice(0, 30), brand = String(f.get("brand") || "").trim().slice(0, 120);
  if (!name || phone.replace(/\D/g, "").length < 10) return NextResponse.json({ error: "Please add your name and phone number." }, { status: 400 });
  const p = payoutFrom(f);
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  const patch: Record<string, string> = { name, phone, brand, payout_bank: p.bank, payout_name: p.name, payout_number: p.number };
  const pw = String(f.get("new_password") || "");
  if (pw) { const problem = passwordProblem(pw); if (problem) return NextResponse.json({ error: problem }, { status: 400 }); patch.password_hash = await hashPassword(pw); }
  const { error } = await db().from("hosts").update(patch).eq("id", h.id);
  return error ? NextResponse.json({ error: "Could not save. Try again." }, { status: 500 }) : NextResponse.json({ ok: true });
}
