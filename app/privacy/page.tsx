import type { Metadata } from "next";
import { Contact, LegalPage } from "../legal";

export const metadata: Metadata = {
  title: "Privacy Policy · Flenjo",
  description: "What personal data Flenjo collects when you buy tickets, why, who it is shared with, and your rights under the Nigeria Data Protection Act.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>This policy explains what personal data Flenjo collects when you use flenjo.live or buy a ticket, why we use it, who we share it with and the rights you have. We handle personal data in line with the Nigeria Data Protection Act 2023.</p>

      <h2>1. What we collect</h2>
      <ul>
        <li><b>Order details you give us:</b> your full name, email address and phone or WhatsApp number, the tickets you choose and the amount due.</li>
        <li><b>Payment evidence:</b> the transfer receipt you upload, if you choose to. We never ask for or store your card details, bank login or PIN.</li>
        <li><b>Ticket use:</b> when your QR code is scanned at the door and by which ticket.</li>
        <li><b>Host accounts:</b> if you host events, your name, brand, email, phone number and the payout bank account you give us, used to run your account, review your events and pay your ticket sales.</li>
        <li><b>Organiser enquiries:</b> if you contact us through the List your event page, the name, contact details and event details you send, used only to discuss selling tickets for your event.</li>
        <li><b>Usage data:</b> pages visited, the website or link that sent you, device and browser type, approximate location (country or city) and actions such as starting checkout. This comes from Google Analytics and Vercel Web Analytics (see section 4).</li>
      </ul>

      <h2>2. Why we use it</h2>
      <ul>
        <li>To hold your tickets, match your bank transfer, confirm your order and send your QR tickets. This is necessary to perform our contract with you.</li>
        <li>To contact you about your order, or about changes to or cancellation of the event.</li>
        <li>To let the organiser check you in at the door and handle refunds.</li>
        <li>To prevent fraud, such as copied or forged tickets. This is in our and the organiser&apos;s legitimate interest.</li>
        <li>To understand how people use Flenjo and improve it, using analytics.</li>
        <li>To keep records we are required to keep by law, for example for tax and accounting.</li>
      </ul>
      <p>We do not sell your personal data. We will only send you marketing messages if you have agreed to receive them, and you can opt out at any time.</p>

      <h2>3. Who we share it with</h2>
      <ul>
        <li><b>The event organiser:</b> your name and ticket details, so they can manage entry, and contact details if an event changes or is cancelled.</li>
        <li><b>Service providers who run Flenjo for us:</b> Supabase (database and secure file storage for receipts), Vercel (website hosting and privacy-friendly visit statistics), Resend (sending ticket and account emails) and Google (Google Analytics). They may only use your data to provide their service to us.</li>
        <li><b>Authorities:</b> when the law requires it, or to protect people&apos;s safety.</li>
      </ul>
      <p>Some of these providers store data outside Nigeria, for example in the European Union or the United States. Where that happens we rely on the safeguards permitted by the Nigeria Data Protection Act, such as the provider&apos;s contractual data protection commitments.</p>

      <h2>4. Cookies and analytics</h2>
      <p>Google Analytics uses cookies to count visits and understand how people find and use Flenjo. Vercel Web Analytics counts page views without cookies. Before any page address is sent to either service, we remove the private codes in order and ticket links, and we never send them your name, email, phone number or receipt. Staff who sign in to the admin area also get a sign-in cookie. You can block or delete cookies in your browser settings, and Google offers a <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noreferrer">browser add-on to opt out of Google Analytics</a>.</p>

      <h2>5. How long we keep it</h2>
      <p>We keep order and ticket records for as long as we need them to run the event, handle refunds and disputes, and meet our legal record-keeping duties, which can be up to six years for financial records. Analytics data is kept for the periods set in those services (Google Analytics is set to its default retention). When data is no longer needed we delete it or make it anonymous.</p>

      <h2>6. Keeping it safe</h2>
      <p>Orders can only be viewed with the private link we give you, receipts are stored in a private, access-controlled store, and only authorised staff can see order details. No system is perfectly secure, so please keep your order link and QR codes private.</p>

      <h2>7. Your rights</h2>
      <p>Under the Nigeria Data Protection Act you can ask us to: give you a copy of your personal data; correct it; delete it, where we no longer need to keep it; restrict or object to how we use it; and give it to you in a portable format. Where we rely on your consent, you can withdraw it at any time. To use these rights, <Contact />. We will reply within 30 days. If you are not satisfied, you can complain to the Nigeria Data Protection Commission (ndpc.gov.ng).</p>

      <h2>8. Children</h2>
      <p>Flenjo is meant for adults. Some events have age limits set by the organiser. We do not knowingly collect data from children under 18 without a parent or guardian&apos;s consent.</p>

      <h2>9. Changes and contact</h2>
      <p>We may update this policy and will change the date at the top when we do. For any privacy question, <Contact />.</p>
    </LegalPage>
  );
}
