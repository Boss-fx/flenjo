import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { checkIn } from "@/lib/checkin";

/** Checks a ticket in for any event. Accepts the raw code or the full QR URL. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  const { code } = await req.json().catch(() => ({}));
  return NextResponse.json(await checkIn(code));
}
