import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { confirmOrder } from "@/lib/orders";
import { config } from "@/lib/config";
import { waNumber } from "@/lib/util";

export async function POST(_req: Request, { params }: { params: Promise<{ ref: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  const { ref } = await params;
  const r = await confirmOrder(ref);
  if (!r.ok || !r.order) return NextResponse.json({ error: r.error }, { status: 409 });
  const o = r.order;
  const link = `${config.siteUrl()}/order/${o.ref}?t=${o.view_token}`;
  const text = `Hi ${o.buyer_name.split(" ")[0]}, your Flenjo payment is confirmed! Your QR tickets are here: ${link}`;
  return NextResponse.json({ ok: true, emailed: r.emailed, whatsapp: `https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(text)}` });
}
