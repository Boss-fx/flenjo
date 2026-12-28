import type { Metadata } from "next";
import Link from "next/link";
import { config } from "@/lib/config";
import { naira } from "@/lib/util";
import { Contact, LegalPage } from "../legal";

export const metadata: Metadata = {
  title: "Terms of Use · Flenjo",
  description: "The terms for buying tickets on Flenjo: fees, bank-transfer payment, QR tickets, entry and refunds.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  const pct = config.feePercent();
  const flat = config.feeFlat();
  const hold = config.holdMinutes();
  return (
    <LegalPage title="Terms of Use">
      <p>These terms apply when you browse Flenjo (flenjo.live) or buy a ticket through it. By placing an order you agree to them. If you do not agree, please do not use the site.</p>

      <h2>1. What Flenjo does</h2>
      <p>Flenjo is a ticketing service. We list events run by independent organisers and sell tickets for them. The organiser named on each event page is responsible for the event itself: the venue, line-up, timing, safety, age limits and house rules. Flenjo is responsible for selling your ticket, confirming your payment and delivering your QR ticket.</p>

      <h2>2. Prices and service fee</h2>
      <p>Ticket prices are set by the organiser and shown in Naira. Each order also carries a Flenjo service fee of {pct > 0 ? <>{pct}% of the ticket subtotal plus {naira(flat)} per ticket</> : <>{naira(flat)} per ticket</>}. {config.bundlePercent() > 0 && <> When one order includes {config.bundleMinQty()} or more tickets, you get {config.bundlePercent()}% off the ticket subtotal.</>}{config.multiEventPercent() > 0 && <> When one order includes tickets for two or more different upcoming events, you get {config.multiEventPercent()}% off the ticket subtotal instead.</>}{(config.bundlePercent() > 0 || config.multiEventPercent() > 0) && <> Only one of these discounts applies to an order (the larger one).</>} You pay your own bank&apos;s transfer charges when you send the payment. The full total is shown before you continue to payment, and that total is what you pay.</p>

      <h2>3. Paying by bank transfer</h2>
      <ul>
        <li>When you place an order, your tickets are held for {hold} minutes while you transfer the exact total to the account shown on your order page.</li>
        <li>Put your order reference in the transfer narration or description so we can match your payment. Uploading your receipt helps us confirm faster.</li>
        <li>If no payment is matched before the hold ends, the order expires and the tickets go back on sale. If you paid but your order expired, contact us with your receipt and reference and we will sort it out.</li>
        <li>We confirm payments manually, usually within 30 minutes between 8am and 10pm. Your order is only final once we confirm it.</li>
        <li>If we cannot find your payment, we will mark the order as not found. Send us your receipt and reference and we will check again.</li>
      </ul>

      <h2>4. Your tickets</h2>
      <ul>
        <li>After confirmation, your QR tickets appear on your order page and are emailed to the address you gave. Keep your order link private: anyone with it can see your tickets.</li>
        <li>Each QR code admits one person, once. The first scan at the door is the one that counts, so do not share or post your codes.</li>
        <li>Tickets may not be resold for more than their face value. Organisers may refuse entry to tickets bought from unofficial sellers.</li>
        <li>The organiser and venue can refuse entry or remove anyone for safety reasons or for breaking house rules, and may search bags at the door.</li>
      </ul>

      <h2>5. Changes, cancellations and refunds</h2>
      <ul>
        <li><b>Event cancelled:</b> you are entitled to a refund of the ticket price. We will contact you using the details on your order and pay the refund to a Nigerian bank account you give us.</li>
        <li><b>Event rescheduled or moved:</b> your ticket stays valid for the new date or venue. If you cannot attend, contact us within 7 days of the change being announced to ask for a refund of the ticket price.</li>
        <li><b>Change of mind:</b> confirmed tickets are not refundable if you simply can no longer attend, unless the organiser agrees.</li>
        <li>The service fee covers payment handling and ticket delivery and is not refunded, except where we made the mistake.</li>
        <li>If you transferred the wrong amount, or paid twice, contact us and we will refund the difference.</li>
      </ul>

      <h2>6. Your responsibilities</h2>
      <p>Give accurate contact details, use your own bank account to pay, and do not misuse the site: no fake orders, no attempts to copy or forge tickets, and no interfering with how the site works. We may cancel orders that break these terms.</p>

      <h2>7. Our liability</h2>
      <p>We work hard to keep Flenjo available and accurate, but the site is provided as it is. Event details come from organisers, and the organiser is responsible for the event. To the extent the law allows, Flenjo is not liable for indirect losses such as travel or hotel costs, and our total liability for an order is limited to the amount you paid for it. Nothing in these terms limits rights you have under Nigerian consumer protection law that cannot be excluded.</p>

      <h2>8. Your data</h2>
      <p>How we handle your details is explained in our <Link href="/privacy">Privacy Policy</Link>.</p>

      <h2 id="hosts">9. Hosting an event on Flenjo</h2>
      <p>If you create a host account and request a checkout, these extra terms apply to you as the host:</p>
      <ul>
        <li>You must run the event, or be authorised by whoever does, and everything you tell us about it must be true. We review every request and may decline, pause or remove an event at any time, for example if details are misleading or we receive complaints.</li>
        <li>Buyers pay Flenjo, and we confirm each payment. We pay your ticket sales (the ticket prices after any Flenjo deals, not the service fee) into the payout account you chose for that event, after the event or on a schedule we agree with you. Make sure that account is in your own or your company&apos;s name and the details are correct; we are not responsible for payments sent to a wrong account you gave us.</li>
        <li>Once your event is approved, you manage it yourself: details, flyer, ticket types, prices and quantities. Price changes apply to new orders only, and you can&apos;t reduce a ticket type below the number already sold. When you change the date, time or venue, we email everyone who already has a ticket.</li>
        <li>You are responsible for the event itself, including refunds owed to buyers if it is cancelled, moved or materially changed. We may hold back payouts to cover refunds and disputes.</li>
        <li>Use your guest list only to run the event. Do not share it or use it for marketing without the buyer&apos;s permission.</li>
        <li>Keep your password private. Anyone with your password, or access to your email (which can reset it), can sign in to your host account.</li>
      </ul>

      <h2>10. Changes to these terms</h2>
      <p>We may update these terms. The version shown when you place an order is the one that applies to that order.</p>

      <h2>11. Law and contact</h2>
      <p>These terms are governed by the laws of the Federal Republic of Nigeria. For questions, problems with an order or refund requests, <Contact />. Please include your order reference.</p>
    </LegalPage>
  );
}
