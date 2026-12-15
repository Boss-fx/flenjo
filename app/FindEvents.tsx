"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** "Find events" in the top bar: on the home page it scrolls to the list every time; elsewhere it opens home at the list. */
export default function FindEvents() {
  const path = usePathname();
  return (
    <Link href="/#events" className="btn ghost" onClick={(e) => {
      const list = path === "/" ? document.getElementById("events") : null;
      if (!list) return;
      e.preventDefault();
      list.scrollIntoView({ behavior: "smooth", block: "start" });
      if (location.hash !== "#events") history.replaceState(null, "", "/#events");
    }}>Find events</Link>
  );
}
