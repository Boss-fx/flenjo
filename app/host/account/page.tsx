import { redirect } from "next/navigation";
import { currentHost } from "@/lib/hostAuth";
import { AccountForm, HostNav } from "../ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account · Flenjo for hosts", robots: { index: false } };

export default async function HostAccount() {
  const host = await currentHost();
  if (!host) redirect("/host");
  return (
    <main className="band"><div className="wrap" style={{ maxWidth: 760 }}>
      <HostNav here="/host/account" brand={host.brand || host.name} />
      <h1 style={{ fontSize: 30, marginBottom: 12 }}>Account</h1>
      <AccountForm host={host} />
    </div></main>
  );
}
