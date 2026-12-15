function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}
/** Keys never contain spaces; strip any whitespace or invisible characters a copy-paste may have added. */
const cleanKey = (v: string) => v.replace(/[\s\u200B-\u200D\u2028\u2029\uFEFF]/g, "");

export const config = {
  siteUrl: () => (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") || "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: () => cleanKey(process.env.SUPABASE_URL || need("NEXT_PUBLIC_SUPABASE_URL")),
  serviceKey: () => cleanKey(need("SUPABASE_SERVICE_ROLE_KEY")),
  bank: () => ({ bank: need("BANK_NAME"), name: need("BANK_ACCOUNT_NAME"), number: cleanKey(need("BANK_ACCOUNT_NUMBER")) }),
  feePercent: () => Number(process.env.FEE_PERCENT ?? 3.5),
  feeFlat: () => Number(process.env.FEE_FLAT_NAIRA ?? 100),
  bundlePercent: () => Number(process.env.BUNDLE_DISCOUNT_PERCENT ?? 2),
  bundleMinQty: () => Number(process.env.BUNDLE_MIN_TICKETS ?? 2),
  multiEventPercent: () => Number(process.env.MULTI_EVENT_DISCOUNT_PERCENT ?? 5),
  holdMinutes: () => Number(process.env.HOLD_MINUTES ?? 30),
  maxTicketsPerOrder: () => Number(process.env.MAX_TICKETS_PER_ORDER ?? 10),
  maxOpenOrders: () => Number(process.env.MAX_OPEN_ORDERS ?? 2),
  adminPassword: () => need("ADMIN_PASSWORD"),
  sessionSecret: () => cleanKey(need("SESSION_SECRET")),
  resendKey: () => cleanKey(process.env.RESEND_API_KEY || ""),
  resendFrom: () => process.env.RESEND_FROM || "Flenjo <tickets@flenjo.live>",
  replyTo: () => process.env.REPLY_TO_EMAIL || process.env.CONTACT_EMAIL || "flenjo.vibes@gmail.com",
  brevoKey: () => cleanKey(process.env.BREVO_API_KEY || ""),
  emailFrom: () => process.env.EMAIL_FROM || "tickets@example.com",
  emailFromName: () => process.env.EMAIL_FROM_NAME || "Flenjo",
  supportWhatsapp: () => process.env.SUPPORT_WHATSAPP || "",
};
