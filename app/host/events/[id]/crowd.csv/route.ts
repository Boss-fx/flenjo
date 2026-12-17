import { currentHost } from "@/lib/hostAuth";
import { hostEvent, hostStats } from "@/lib/hosts";
import { slugify } from "@/lib/util";

const cell = (v: string) => (/[",\n]/.test(v) || /^[=+\-@]/.test(v) ? `"${v.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : v);

/** The host's guest list as a spreadsheet file. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await currentHost();
  if (!host) return new Response("Please sign in again.", { status: 401 });
  const { id } = await params;
  const mine = await hostEvent(host, id);
  if (!mine) return new Response("Not found", { status: 404 });
  const st = await hostStats(mine.event);
  const rows = [["Name", "Ticket", "Code ends", "Checked in"], ...st.crowd.map((c) => [c.name, c.type, c.code.replace("…", ""), c.checkedIn ? new Date(c.checkedIn).toLocaleString("en-NG", { timeZone: "Africa/Lagos" }) : ""])];
  return new Response("\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${slugify(mine.event.title)}-guests.csv"`, "cache-control": "private, no-store" },
  });
}
