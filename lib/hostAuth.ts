import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { config } from "./config";
import { db, HostRow } from "./db";

const COOKIE = "fj_host";
const LINK_MINUTES = 30, SESSION_DAYS = 30;
const sign = (kind: string, v: string) => crypto.createHmac("sha256", config.sessionSecret()).update(`${kind}:${v}`).digest("base64url");
const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Verifies "<hostId>.<expiry>.<sig>" for the given kind and returns the host id, or null. */
function open(kind: string, raw: string | undefined | null): string | null {
  const p = String(raw || "").split(".");
  if (p.length !== 3 || !/^[0-9a-f-]{36}$/i.test(p[0]) || !(Number(p[1]) > Date.now())) return null;
  return same(p[2], sign(kind, `${p[0]}.${p[1]}`)) ? p[0] : null;
}
const seal = (kind: string, id: string, ms: number) => { const v = `${id}.${Date.now() + ms}`; return `${v}.${sign(kind, v)}`; };

/** One-tap sign-in link, valid for 30 minutes. */
export const signInLink = (hostId: string, next = "/host/dashboard") =>
  `${config.siteUrl()}/api/host/auth?k=${encodeURIComponent(seal("link", hostId, LINK_MINUTES * 60e3))}&next=${encodeURIComponent(next)}`;
export const hostFromLink = (k: string | null) => open("link", k);

export async function startHostSession(hostId: string) {
  (await cookies()).set(COOKIE, seal("session", hostId, SESSION_DAYS * 864e5), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
  });
}
export async function endHostSession() { (await cookies()).delete(COOKIE); }

/** The signed-in host, or null. */
export async function currentHost(): Promise<HostRow | null> {
  const id = open("session", (await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  const { data } = await db().from("hosts").select("*").eq("id", id).maybeSingle<HostRow>();
  return data || null;
}
