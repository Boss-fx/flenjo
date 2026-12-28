import crypto from "node:crypto";
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid misreading
export function randomCode(len: number): string {
  const bytes = crypto.randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHA[bytes[i] % ALPHA.length];
  return s;
}
export const orderRef = () => "FJ-" + randomCode(6);
export const ticketCode = () => randomCode(12);
export const viewToken = () => crypto.randomBytes(18).toString("base64url");
export const naira = (n: number) => (n === 0 ? "Free" : "₦" + n.toLocaleString("en-NG"));
export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "event";
}
/** How the service fee reads to people: "₦500 per ticket", or "3% + ₦100 per ticket" if a percentage is set. */
export function feeLabel(percent: number, flat: number) {
  const f = "₦" + flat.toLocaleString("en-NG");
  return percent > 0 ? `${percent}% + ${f} per ticket` : `${f} per ticket`;
}
export function fees(subtotal: number, qty: number, percent: number, flat: number) {
  if (subtotal === 0) return 0;
  return Math.round((subtotal * percent) / 100 + flat * qty);
}
/** Bundle discount: a percent off the ticket subtotal when one payment covers at least `minQty` tickets. */
export function bundleDiscount(subtotal: number, qty: number, percent: number, minQty: number) {
  if (!subtotal || percent <= 0 || qty < minQty) return 0;
  return Math.round((subtotal * percent) / 100);
}
/**
 * The deal for one payment: multiEventPercent off when it covers 2+ different events,
 * otherwise bundlePercent off for minQty+ tickets. Only the better of the two applies.
 * Keep in step with the copy in app/e/[slug]/Checkout.tsx.
 */
export function orderDiscount(subtotal: number, qty: number, events: number, o: { bundlePercent: number; bundleMinQty: number; multiEventPercent: number }) {
  if (!subtotal) return { percent: 0, amount: 0 };
  const multi = events >= 2 && o.multiEventPercent > 0 ? o.multiEventPercent : 0;
  const bundle = qty >= o.bundleMinQty && o.bundlePercent > 0 ? o.bundlePercent : 0;
  const percent = Math.max(multi, bundle);
  return { percent, amount: Math.round((subtotal * percent) / 100) };
}
/** Turn a Nigerian phone number into wa.me format (234...). */
export function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("234")) return d;
  if (d.startsWith("0")) return "234" + d.slice(1);
  return d;
}
