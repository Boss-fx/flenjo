import { NextResponse } from "next/server";
import { currentHost } from "@/lib/hostAuth";
import { hostEvent } from "@/lib/hosts";
import { checkIn } from "@/lib/checkin";

/** Door scanning for a host: only tickets for their own event get in. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await currentHost();
  if (!host) return NextResponse.json({ result: "invalid", message: "Signed out. Sign in again." }, { status: 401 });
  const { id } = await params;
  if (!(await hostEvent(host, id))) return NextResponse.json({ result: "invalid", message: "Event not found" }, { status: 404 });
  const { code } = await req.json().catch(() => ({}));
  return NextResponse.json(await checkIn(code, id));
}
