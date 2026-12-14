import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import AdminNav from "../AdminNav";
import Scanner from "./Scanner";
export const dynamic = "force-dynamic";
export default async function Scan() {
  if (!(await isAdmin())) redirect("/admin/login");
  return <main className="band"><div className="wrap" style={{ maxWidth: 560 }}><AdminNav here="/admin/scan" /><h1 style={{ fontSize: 28, marginBottom: 12 }}>Door scanner</h1><Scanner /></div></main>;
}
