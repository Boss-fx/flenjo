import Link from "next/link";
export default function AdminNav({ here }: { here: string }) {
  const L = (href: string, label: string) => <Link href={href} className={`btn ${here === href ? "" : "ghost"}`}>{label}</Link>;
  return <div className="row" style={{ marginBottom: 20 }}>{L("/admin", "Payments")}{L("/admin/events", "Events")}{L("/admin/scan", "Door scanner")}</div>;
}
