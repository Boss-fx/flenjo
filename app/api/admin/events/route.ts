import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { randomCode, slugify } from "@/lib/util";

const CATS = ["Music", "Comedy", "Tech", "Food & drink", "Sports", "Art", "Parties"];

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (b?.toggle) {
    const { error } = await db().from("events").update({ published: !!b.published }).eq("id", b.toggle);
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  const title = String(b?.title || "").trim(), venue = String(b?.venue || "").trim(), city = String(b?.city || "").trim();
  const startsAt = new Date(`${b?.date}T${b?.time || "19:00"}:00+01:00`);
  const tiers: { name: string; price: number; quantity: number }[] = (b?.tiers || [])
    .map((t: { name: string; price: unknown; quantity: unknown }) => ({ name: String(t.name || "").trim(), price: Math.max(0, Math.round(Number(t.price))), quantity: Math.max(0, Math.round(Number(t.quantity))) }))
    .filter((t: { name: string; quantity: number }) => t.name && t.quantity > 0);
  if (!title || !venue || !city || isNaN(startsAt.getTime()) || !tiers.length) return NextResponse.json({ error: "Fill in the title, venue, city, date and at least one ticket type." }, { status: 400 });
  const s = db();
  const slug = `${slugify(title)}-${randomCode(4).toLowerCase()}`;
  const { data: ev, error } = await s.from("events").insert({
    slug, title, venue, city, description: String(b?.description || ""), category: CATS.includes(b?.category) ? b.category : "Music", starts_at: startsAt.toISOString(),
    image_url: /^(https:\/\/|\/)/.test(String(b?.image_url || "")) ? String(b.image_url) : null,
  }).select("id, slug").single();
  if (error || !ev) return NextResponse.json({ error: error?.message || "Failed" }, { status: 500 });
  const { error: e2 } = await s.from("ticket_types").insert(tiers.map((t, i) => ({ ...t, event_id: ev.id, sort: i })));
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
  return NextResponse.json({ ok: true, slug: ev.slug });
}
