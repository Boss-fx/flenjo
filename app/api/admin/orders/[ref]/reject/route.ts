import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { rejectOrder } from "@/lib/orders";

export async function POST(_req: Request, { params }: { params: Promise<{ ref: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  const { ref } = await params;
  return (await rejectOrder(ref)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Order not found or already handled." }, { status: 409 });
}
