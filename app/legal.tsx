import { config } from "@/lib/config";

/** Public contact for buyers. Set CONTACT_EMAIL in Vercel to change it. */
export const contactEmail = () => process.env.CONTACT_EMAIL || "flenjo.vibes@gmail.com";
export const UPDATED = "15 December 2026";

export function Contact() {
  const wa = config.supportWhatsapp();
  return (
    <>
      email <a href={`mailto:${contactEmail()}`}>{contactEmail()}</a>
      {wa && <> or WhatsApp <a href={`https://wa.me/${wa}`}>+{wa}</a></>}
    </>
  );
}

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="band">
      <div className="wrap legal" style={{ maxWidth: 760, display: "block" }}>
        <h1 style={{ fontSize: "clamp(30px,4vw,42px)" }}>{title}</h1>
        <p className="small mut">Last updated {UPDATED}</p>
        {children}
      </div>
    </main>
  );
}
