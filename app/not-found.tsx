import Link from "next/link";
export default function NotFound() {
  return <main className="band"><div className="wrap" style={{ maxWidth: 520 }}><h1 style={{ fontSize: 30 }}>We couldn&apos;t find that page</h1><p className="mut">The link may be incomplete. Order links include a private code after <b>?t=</b>.</p><div className="row"><Link className="btn" href="/">See events</Link><Link className="btn ghost" href="/tickets">Find my tickets</Link></div></div></main>;
}
