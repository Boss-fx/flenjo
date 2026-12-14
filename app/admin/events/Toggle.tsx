"use client";
import { useRouter } from "next/navigation";
export default function Toggle({ id, published }: { id: string; published: boolean }) {
  const r = useRouter();
  return <button className="btn ghost" onClick={async () => { await fetch("/api/admin/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ toggle: id, published: !published }) }); r.refresh(); }}>{published ? "Hide from site" : "Publish"}</button>;
}
