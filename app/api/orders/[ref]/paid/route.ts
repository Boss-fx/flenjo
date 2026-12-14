import { NextResponse } from "next/server";
import { db, OrderRow } from "@/lib/db";

const MAX = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

export async function POST(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const s = db();
  const { data: order } = await s.from("orders").select("*").eq("ref", ref).maybeSingle<OrderRow>();
  if (!order || order.view_token !== form.get("t")) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (!["awaiting_payment", "paid_claimed"].includes(order.status)) return NextResponse.json({ error: "This order can no longer be updated." }, { status: 409 });

  let receipt_path = order.receipt_path;
  const file = form.get("receipt");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX || !TYPES[file.type]) return NextResponse.json({ error: "Receipt must be an image or PDF under 5 MB." }, { status: 400 });
    receipt_path = `${ref}/${Date.now()}.${TYPES[file.type]}`;
    const { error } = await s.storage.from("receipts").upload(receipt_path, file, { contentType: file.type });
    if (error) return NextResponse.json({ error: "Upload failed. Try again or continue without a receipt." }, { status: 500 });
  }
  await s.from("orders").update({ status: "paid_claimed", claimed_at: new Date().toISOString(), receipt_path }).eq("id", order.id);
  return NextResponse.json({ ok: true });
}
