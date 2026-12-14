import Link from "next/link";
export default function NotFound() {
  return <main className="band"><div className="wrap" style={{ maxWidth: 520 }}><h1 style={{ fontSize: 30 }}>We couldn&apos;t find that page</h1><p className="mut">The link may be incomplete. Order links include a private code after <b>?t=</b>.</p><Link className="btn" href="/">See events</Link></div></main>;
}
