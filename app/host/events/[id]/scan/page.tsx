import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentHost } from "@/lib/hostAuth";
import { hostEvent } from "@/lib/hosts";
import Scanner from "../../../../admin/scan/Scanner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Door scanner · Flenjo for hosts", robots: { index: false } };

export default async function HostScan({ params }: { params: Promise<{ id: string }> }) {
  const host = await currentHost();
  const { id } = await params;
  if (!host) redirect("/host");
  const mine = await hostEvent(host, id);
  if (!mine) notFound();
  return (
    <main className="band"><div className="wrap" style={{ maxWidth: 560 }}>
      <Link href={`/host/events/${id}`} className="small">← {mine.event.title}</Link>
      <h1 style={{ fontSize: 28, margin: "8px 0 12px" }}>Door scanner</h1>
      <p className="small mut">Point the camera at a guest&apos;s QR code. Only tickets for this event are let in, and each one works once. Your team stays signed in on this phone for 30 days.</p>
      <Scanner endpoint={`/api/host/events/${id}/checkin`} />
    </div></main>
  );
}
