import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentHost } from "@/lib/hostAuth";
import HostAuth from "./HostAuth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Flenjo for hosts",
  description: "Create a free Flenjo host account: request a checkout for your event, choose where your ticket sales are paid, track sales and scan tickets at the door.",
  alternates: { canonical: "/host" },
};

export default async function HostHome({ searchParams }: { searchParams: Promise<{ expired?: string; signin?: string }> }) {
  if (await currentHost()) redirect("/host/dashboard");
  const { expired, signin } = await searchParams;
  return (
    <main className="band"><div className="wrap" style={{ maxWidth: 520, display: "grid", gap: 16 }}>
      <span className="small mut" style={{ letterSpacing: 2 }}>FLENJO FOR HOSTS</span>
      <h1 style={{ fontSize: 34 }}>Your events, your crowd, your checkout</h1>
      <p className="mut" style={{ margin: 0 }}>Create your event, tell us where to pay your ticket sales, and get a Flenjo checkout page to share. Track every sale and scan tickets at the door from your phone.</p>
      {expired && <p className="panel" style={{ margin: 0 }}>That link has expired. Sign in with your password, or ask for a new reset link.</p>}
      <HostAuth startOn={signin || expired ? "signin" : "signup"} />
      <p className="small mut">Want to talk to us first? <Link href="/partner#apply">Send us a message</Link>.</p>
    </div></main>
  );
}
