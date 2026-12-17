import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentHost } from "@/lib/hostAuth";
import { hostEvent } from "@/lib/hosts";
import { uploadFlyer } from "@/lib/flyers";

/** Host controls for one event: pause or resume sales, edit the description, change or remove the flyer. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await currentHost();
  if (!host) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { id } = await params;
  const mine = await hostEvent(host, id);
  if (!mine) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  const f = await req.formData().catch(() => null);
  if (!f) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const s = db();
  const action = String(f.get("action") || "");
  if (action === "pause" || action === "resume") {
    await s.from("events").update({ sales_paused: action === "pause" }).eq("id", id);
    return NextResponse.json({ ok: true });
  }
  if (action === "edit") {
    const patch: Record<string, unknown> = { description: String(f.get("description") || "").trim().slice(0, 3000) };
    if (f.get("remove_flyer") === "on") patch.image_url = null;
    const flyer = await uploadFlyer(f.get("flyer"), mine.event.slug);
    if (flyer.error) return NextResponse.json({ error: flyer.error }, { status: 400 });
    if (flyer.url) patch.image_url = flyer.url;
    await s.from("events").update(patch).eq("id", id);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
