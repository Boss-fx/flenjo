import { NextResponse } from "next/server";
import { endHostSession } from "@/lib/hostAuth";
export async function POST() { await endHostSession(); return NextResponse.json({ ok: true }); }
