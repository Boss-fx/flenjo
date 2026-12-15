"use client";
import { useEffect } from "react";
import { track } from "../../Measure";

/** Reports a confirmed order to GA4 once per browser. */
export default function TrackPurchase({ refCode, value, items }: { refCode: string; value: number; items: { item_name: string; price: number; quantity: number }[] }) {
  useEffect(() => {
    const key = `flenjo_purchase_${refCode}`;
    try { if (localStorage.getItem(key)) return; } catch { /* storage may be blocked */ }
    track("purchase", { transaction_id: refCode, currency: "NGN", value, items });
    try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
  }, [refCode, value, items]);
  return null;
}
