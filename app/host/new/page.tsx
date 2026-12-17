import { redirect } from "next/navigation";
import { currentHost } from "@/lib/hostAuth";
import { config } from "@/lib/config";
import { HostNav } from "../ui";
import RequestForm from "./RequestForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Request a checkout · Flenjo for hosts", robots: { index: false } };

export default async function NewCheckout() {
  const host = await currentHost();
  if (!host) redirect("/host");
  return (
    <main className="band"><div className="wrap" style={{ maxWidth: 760 }}>
      <HostNav here="/host/new" brand={host.brand || host.name} />
      <h1 style={{ fontSize: 30 }}>Request a checkout</h1>
      <p className="mut">Tell us about your event. We review every request, usually within a day, then your checkout page goes live and you can start sharing it.</p>
      <RequestForm payout={{ bank: host.payout_bank, name: host.payout_name, number: host.payout_number }} feePercent={config.feePercent()} feeFlat={config.feeFlat()} />
    </div></main>
  );
}
