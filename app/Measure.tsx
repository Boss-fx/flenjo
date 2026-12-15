"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** GA4 measurement ID (G-XXXXXXX). Set NEXT_PUBLIC_GA_ID in Vercel; without it only Vercel Web Analytics runs. */
const GA = process.env.NEXT_PUBLIC_GA_ID;

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; va?: (...args: unknown[]) => void; vaq?: unknown[] }
}

/** Order and ticket links carry private codes: report them without the code, and never report admin pages. */
export function cleanPath(p: string): string | null {
  if (p.startsWith("/admin")) return null;
  return p.replace(/^\/order\/[^/?#]+/, "/order/[ref]").replace(/^\/t\/[^/?#]+/, "/t/[code]");
}

let gaReady = false;
function ensureGtag(): boolean {
  if (!GA || typeof window === "undefined") return false;
  if (!gaReady) {
    window.dataLayer = window.dataLayer || [];
    // gtag must push the real `arguments` object, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.gtag = window.gtag || function () { window.dataLayer!.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA, { send_page_view: false });
    gaReady = true;
  }
  return true;
}

/** Send a GA4 event (no-op when GA is not configured). */
export function track(name: string, params: Record<string, unknown> = {}) {
  try { if (ensureGtag()) window.gtag!("event", name, params); } catch { /* analytics must never break the page */ }
}

export default function Measure() {
  const path = usePathname() || "/";
  useEffect(() => {
    const clean = cleanPath(path);
    if (!clean || !ensureGtag()) return;
    // Next streams page metadata after the first paint, so read the title once it has been applied.
    const id = setTimeout(() => window.gtag!("event", "page_view", { page_path: clean, page_location: window.location.origin + clean, page_title: document.title }), 600);
    return () => clearTimeout(id);
  }, [path]);

  return (
    <>
      <Script id="va-init" strategy="afterInteractive">{`
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
window.va("beforeSend", function (e) {
  try {
    var u = new URL(e.url);
    if (u.pathname.indexOf("/admin") === 0) return null;
    u.pathname = u.pathname.replace(/^\\/order\\/[^/]+/, "/order/[ref]").replace(/^\\/t\\/[^/]+/, "/t/[code]");
    u.search = "";
    return Object.assign({}, e, { url: u.toString() });
  } catch (_) { return e; }
});`}</Script>
      <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
      {GA && <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />}
    </>
  );
}
