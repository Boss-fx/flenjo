"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function AutoRefresh({ seconds }: { seconds: number }) {
  const r = useRouter();
  useEffect(() => { const id = setInterval(() => r.refresh(), seconds * 1000); return () => clearInterval(id); }, [r, seconds]);
  return null;
}
