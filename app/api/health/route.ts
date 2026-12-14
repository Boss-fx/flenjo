import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Quick status check: is the database reachable with the server key? Never returns secrets. */
export async function GET() {
  const checks: Record<string, string> = {};
  for (const k of ["SUPABASE_URL", "SITE_URL", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "BANK_ACCOUNT_NUMBER", "ADMIN_PASSWORD", "SESSION_SECRET", "BREVO_API_KEY"]) {
    const v = process.env[k];
    checks[k] = !v ? "missing" : /[\s\u2028\u2029\u200B-\u200D\uFEFF]/.test(v) ? "set (stray characters removed automatically)" : "set";
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  checks.key_type = key.startsWith("sb_secret_") ? "secret key" : key.startsWith("sb_publishable_") ? "PUBLISHABLE key (wrong one)" : key.startsWith("eyJ") ? "legacy JWT key" : "unknown format";
  try {
    const { count, error } = await db().from("events").select("id", { count: "exact", head: true });
    checks.database = error ? `error: ${error.message}` : `ok (${count} events)`;
  } catch (e) {
    checks.database = `error: ${(e as Error).message}`;
  }
  return NextResponse.json(checks);
}
