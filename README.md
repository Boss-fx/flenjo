# Flenjo — tickets to the soft life

Live at **https://www.flenjo.live**

Event ticketing for Nigeria with **bank-transfer checkout**: buyers transfer to your account, you confirm the payment against your bank alert, and their **QR tickets** go out by email. Door staff scan tickets with any phone.

Built with Next.js (App Router), Supabase (database and receipt storage) and Resend (ticket email). Hosted on Vercel.

## What's in v1.0

**For buyers**
- Event pages with the organiser's flyer, or an automatic **Flenjo cover** (title, date, venue, price) when there isn't one.
- Checkout by bank transfer: tickets are **held** while the buyer transfers, with the exact amount and an order reference to put in the narration.
- **Pricing**: tickets sell at the organiser's price. Buyers pay a flat ₦500 Flenjo service fee per ticket (`SERVICE_FEE_PER_TICKET`). Deals are off by default and can be switched back on with `PROMO_BUNDLE_PERCENT` / `PROMO_MULTI_EVENT_PERCENT`.
- QR tickets by email (one QR per ticket) and on the private order page.
- **Find my tickets** (`/tickets`): a buyer enters their email and gets their order links again.

**For hosts** (`/host`)
- Host sub-accounts with email and password (scrypt-hashed; email is only sent for a password reset) and a default payout account.
- **Request a checkout**: event details, ticket types, flyer upload and the bank account Flenjo pays that event's ticket sales into. Events go live when the team approves them.
- Event dashboard: checkout link and covers to share, live ticket sales, orders, payout due, the guest list (download as a spreadsheet file), pause/resume sales, and a door scanner that only admits that event's tickets.
- Hosts edit everything themselves, no approval needed: name, date, time, venue, category, description, flyer, ticket types, prices and quantities (never below what's sold; price changes apply to new orders). A new date, time or venue is emailed to every ticket holder, and the team gets a note of each change to a live event.
- Buyers still pay Flenjo's account and the team still confirms every payment; the service fee is Flenjo's and ticket sales are paid out to the host.

**For the Flenjo team**
- `/admin`: confirm or reject bank transfers (with receipt previews), WhatsApp button to send the ticket link.
- `/admin/events`: review host checkout requests (approve or decline, with a note emailed to the host), see each host's payout account and what's due, record payouts sent, create events, hide/show events and download covers.
- `/admin/scan`: phone door scanner; each QR checks in once.
- `/partner`: "List your event" page for organisers; enquiries are emailed to the team with the organiser as reply-to.

**Built in**
- Anti-hoarding: max tickets per order, max unpaid orders per email/phone, and a bot trap on checkout and forms.
- Unpaid orders expire after the hold time and their tickets go back on sale.
- Measurement: Vercel Web Analytics plus Google Analytics 4 (page views and the ticket funnel: `view_item`, `add_to_cart`, `begin_checkout`, `add_payment_info`, `purchase`). Private order and ticket codes are stripped before anything is reported; admin pages are never tracked.
- SEO: sitemap, robots.txt, canonical URLs and share previews for every event.
- Terms of Use and Privacy Policy (Nigeria Data Protection Act 2023).

## How an order flows

1. Buyer picks tickets (optionally adding other upcoming events) and enters name, email and phone. Tickets are held for `HOLD_MINUTES`.
2. Buyer sees your bank details, the exact amount and an order reference (e.g. `FJ-7KQ2MD`), transfers, can upload a receipt and taps **I've sent ₦…**.
3. You open **/admin**, check your **real bank alert**, and tap **Payment received: send tickets** (or **Not received**, which releases the tickets).
4. Tickets are created per event, emailed with QR codes, and shown on the buyer's order page.
5. At the door, open **/admin/scan** on any phone.

## Setup

### 1. Supabase (database)
1. Create a project at https://supabase.com.
2. **SQL Editor → New query**: paste all of `supabase/schema.sql` and **Run** (safe to run again).
3. From **Project Settings → API**, copy the Project URL and the `service_role` key.

### 2. Resend (ticket email)
1. Create an account at https://resend.com and add your domain under **Domains**; add the DNS records it shows (DKIM, SPF, DMARC) at your domain registrar.
2. Create an API key with sending access.
The free plan sends 3,000 emails a month (100 a day). Brevo still works as a fallback if only `BREVO_API_KEY` is set.

### 3. Vercel
1. Import the repo at https://vercel.com, then add the variables from `.env.example` under **Settings → Environment Variables**:
   - `SITE_URL`, `NEXT_PUBLIC_SITE_URL`: your address, e.g. `https://www.flenjo.live`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `BANK_NAME`, `BANK_ACCOUNT_NAME`, `BANK_ACCOUNT_NUMBER`
   - `HOLD_MINUTES`
   - `SERVICE_FEE_PER_TICKET` (500), `SERVICE_FEE_PERCENT` (0), `PROMO_BUNDLE_PERCENT` (0), `BUNDLE_MIN_TICKETS`, `PROMO_MULTI_EVENT_PERCENT` (0)
   - `MAX_TICKETS_PER_ORDER`, `MAX_OPEN_ORDERS`
   - `ADMIN_PASSWORD` (strong), `SESSION_SECRET` (long random string)
   - `RESEND_API_KEY`, `RESEND_FROM` (e.g. `Flenjo <tickets@flenjo.live>`), `REPLY_TO_EMAIL`, `CONTACT_EMAIL`, `SUPPORT_WHATSAPP` (234… format)
   - `NEXT_PUBLIC_GA_ID` (optional, `G-…`)
2. Turn on **Analytics** in the Vercel project for Web Analytics.
3. Deploy, then add your domain under **Settings → Domains**.

`NEXT_PUBLIC_*` variables must be the **Config** type in Vercel and need a redeploy after changes.

## Run locally
```bash
cp .env.example .env.local   # fill it in
npm install
npm run dev                  # http://localhost:3000
```

## Security notes
- The `service_role` key stays on the server. Never put it in client code or share it.
- Confirm payments from your bank app or statement, **never from the screenshot alone**; fake receipts are common.
- Order pages are private links (`/order/REF?t=…`); anyone with the link can see that order's tickets.
- Ticket codes are random 12-character codes; each checks in once.

## Next steps (after v1.0)
- **Automatic payment confirmation** with a provider's dedicated virtual accounts and webhooks, replacing the manual confirm step.
- **Organiser accounts** with their own dashboards and payouts, instead of one admin password.
- **Paid Resend plan** once confirmed orders regularly pass 100 a day.
