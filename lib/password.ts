import "server-only";
import crypto from "node:crypto";

const N = 16384, KEYLEN = 64;
const scrypt = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => crypto.scrypt(pw, salt, KEYLEN, { N, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))));

/** "scrypt$<salt>$<hash>", both base64url. */
export async function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString("base64url")}$${(await scrypt(pw, salt)).toString("base64url")}`;
}

export async function checkPassword(pw: string, stored: string) {
  const [kind, salt, hash] = String(stored || "").split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const got = await scrypt(pw, Buffer.from(salt, "base64url"));
  const want = Buffer.from(hash, "base64url");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

export const passwordProblem = (pw: string) =>
  pw.length < 8 ? "Use at least 8 characters for your password." : pw.length > 200 ? "That password is too long." : "";
