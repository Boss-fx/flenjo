import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { config } from "./config";

const COOKIE = "fj_admin";
const sign = (v: string) => crypto.createHmac("sha256", config.sessionSecret()).update(v).digest("base64url");

export function checkPassword(p: string) {
  const a = Buffer.from(p), b = Buffer.from(config.adminPassword());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function startSession() {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const v = `admin.${exp}`;
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
}
export async function isAdmin(): Promise<boolean> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return false;
  const i = raw.lastIndexOf(".");
  const v = raw.slice(0, i), sig = raw.slice(i + 1);
  const good = sign(v);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  return Number(v.split(".")[1]) > Date.now();
}
export async function endSession() { (await cookies()).delete(COOKIE); }
