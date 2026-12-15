import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db, EventRow, TicketType } from "@/lib/db";
import { when, naira } from "@/lib/util";

export const runtime = "nodejs";

/** Flenjo's own fonts, shipped with the app (see outputFileTracingIncludes in next.config.ts). */
async function fonts() {
  const dir = (pkg: string) => path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files");
  const load = async (pkg: string, file: string) => readFile(path.join(dir(pkg), file)).catch(() => null);
  const [display, italic, body, bold, symbols] = await Promise.all([
    load("fraunces", "fraunces-latin-600-normal.woff"), load("fraunces", "fraunces-latin-500-italic.woff"),
    load("manrope", "manrope-latin-400-normal.woff"), load("manrope", "manrope-latin-700-normal.woff"),
    load("fraunces", "fraunces-latin-ext-600-normal.woff"), // has the naira sign (₦), which Manrope lacks
  ]);
  const out: { name: string; data: Buffer; weight: 400 | 500 | 600 | 700; style: "normal" | "italic" }[] = [];
  if (display) out.push({ name: "Fraunces", data: display, weight: 600, style: "normal" });
  if (italic) out.push({ name: "Fraunces", data: italic, weight: 500, style: "italic" });
  if (body) out.push({ name: "Manrope", data: body, weight: 400, style: "normal" });
  if (bold) out.push({ name: "Manrope", data: bold, weight: 700, style: "normal" });
  if (symbols) out.push({ name: "Flenjo Symbols", data: symbols, weight: 600, style: "normal" });
  return out;
}

const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -86 140 172"><rect x="-62" y="-80" width="124" height="160" rx="24" fill="#fbeeea"/><circle cx="-62" cy="0" r="15" fill="#6b1640"/><circle cx="62" cy="0" r="15" fill="#6b1640"/><path d="M0 56 L0 -40" stroke="#8c1d4f" stroke-width="5" stroke-linecap="round"/><g transform="translate(-2,42) rotate(-30) scale(.86)"><path d="M0 0 C-27 -20 -25 -58 0 -80 C25 -58 27 -20 0 0Z" fill="#8c1d4f"/></g><g transform="translate(2,42) rotate(30) scale(.86)"><path d="M0 0 C-27 -20 -25 -58 0 -80 C25 -58 27 -20 0 0Z" fill="#c2577f"/></g><circle cx="0" cy="-50" r="10" fill="#d9a441"/></svg>`;
const markSrc = `data:image/svg+xml;base64,${Buffer.from(MARK).toString("base64")}`;

/**
 * A Flenjo-branded cover for any event: GET /e/<slug>/cover (1080×1350, for the event page and Instagram)
 * or /e/<slug>/cover?f=og (1200×630, the link-share preview).
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const og = new URL(req.url).searchParams.get("f") === "og";
  const { data: e } = await db().from("events").select("*, ticket_types(*)").eq("slug", slug).eq("published", true)
    .maybeSingle<EventRow & { ticket_types: TicketType[] }>();
  if (!e) return new Response("Not found", { status: 404 });

  const prices = e.ticket_types.filter((t) => t.quantity > t.sold).map((t) => t.price);
  const from = prices.length ? `From ${naira(Math.min(...prices))}` : "Tickets on Flenjo";
  const date = when(e.starts_at);
  const W = og ? 1200 : 1080, H = og ? 630 : 1350;
  const titleSize = og ? (e.title.length > 34 ? 62 : 76) : (e.title.length > 30 ? 92 : e.title.length > 18 ? 112 : 132);
  const ring = (size: number, x: number, y: number, o: number) => (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size, border: "6px solid #f4cfc8", opacity: o, display: "flex" }} />
  );

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: og ? 56 : 80,
        background: "linear-gradient(150deg, #8c1d4f 0%, #6b1640 45%, #2a0f1f 100%)", color: "#fbeeea", fontFamily: "Manrope", position: "relative" }}>
        {ring(og ? 520 : 900, W - (og ? 60 : 40), og ? 80 : 240, 0.18)}
        {ring(og ? 360 : 640, W - (og ? 60 : 40), og ? 80 : 240, 0.22)}
        {ring(og ? 200 : 380, W - (og ? 60 : 40), og ? 80 : 240, 0.28)}
        <div style={{ position: "absolute", left: og ? 56 : 80, right: og ? 56 : 80, bottom: og ? 150 : 250, height: 4, background: "#d9a441", opacity: 0.85, display: "flex" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={markSrc} width={og ? 46 : 64} height={og ? 56 : 78} />
          <div style={{ fontFamily: "Fraunces", fontStyle: "italic", fontWeight: 500, fontSize: og ? 44 : 60, display: "flex" }}>flenjo</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: og ? 14 : 24, maxWidth: og ? 900 : 920 }}>
          <div style={{ display: "flex" }}>
            <div style={{ background: "#d9a441", color: "#2a0f1f", fontWeight: 700, fontSize: og ? 22 : 30, letterSpacing: 3, padding: og ? "6px 18px" : "10px 24px", borderRadius: 999, display: "flex" }}>{e.category.toUpperCase()}</div>
          </div>
          <div style={{ fontFamily: "Fraunces", fontWeight: 600, fontSize: titleSize, lineHeight: 1.02, display: "flex" }}>{e.title}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: og ? 28 : 40, color: "#f4cfc8" }}>
            <div style={{ display: "flex" }}>{date}</div>
            <div style={{ display: "flex" }}>{e.venue}, {e.city}</div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: og ? 28 : 38 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontWeight: 700, display: "flex" }}>{from}</div>
            <div style={{ color: "#f4cfc8", fontSize: og ? 22 : 30, display: "flex" }}>Pay by transfer · QR ticket by email</div>
          </div>
          <div style={{ fontWeight: 700, color: "#d9a441", display: "flex" }}>flenjo.live</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await fonts(), headers: { "cache-control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
