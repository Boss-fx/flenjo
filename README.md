# Flenjo — tickets to the soft life

Event ticketing with **bank-transfer checkout**: buyers pay into your account, you confirm the payment, and their **QR tickets** go out by email and WhatsApp. Door staff scan tickets with a phone.

Built with Next.js, Supabase (database + receipt storage) and Brevo (email). Hosts free on Vercel.

## How it works

1. Buyer picks tickets on an event page and enters name, email and phone. The tickets are **held** for 30 minutes.
2. Buyer sees your bank details, the exact amount and an order reference (e.g. `FJ-7KQ2MD`), transfers, uploads a receipt and taps **I've sent ₦…**.
3. You open **/admin**, compare against your **real bank alert**, and tap **Payment received: send tickets** (or **Not received**, which releases the tickets).
4. Tickets are created, emailed with QR codes attached, and shown on the buyer's order page. A WhatsApp button sends them the link too.
5. At the door, open **/admin/scan** on any phone. Each QR works once.

Unpaid orders expire after the hold time and their tickets go back on sale. Free tickets are issued instantly.

## Setup (about 30 minutes)

### 1. Supabase (database)
1. Create a free project at https://supabase.com
2. Open **SQL Editor → New query**, paste everything in `supabase/schema.sql`, click **Run**. (Safe to run again.)
3. From **Project Settings → API**, copy the **Project URL** and the **service_role** key.

### 2. Brevo (ticket emails)
1. In Brevo: **Settings → Senders, domains** — add and verify your sending domain or address (e.g. `tickets@flenjo.ng`).
2. **Settings → SMTP & API → API keys** — create a key.
Without Brevo the app still works; you send tickets with the WhatsApp button instead.

### 3. Deploy on Vercel
1. Push this folder to GitHub, then **Add New → Project** at https://vercel.com and import the repo.
2. Add the environment variables from `.env.example` (Settings → Environment Variables):
   - `NEXT_PUBLIC_SITE_URL` — your final address, e.g. `https://flenjo.ng`
   - `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `BANK_NAME`, `BANK_ACCOUNT_NAME`, `BANK_ACCOUNT_NUMBER`
   - `FEE_PERCENT`, `FEE_FLAT_NAIRA`, `HOLD_MINUTES`
   - `ADMIN_PASSWORD` (strong!), `SESSION_SECRET` (any long random string)
   - `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `SUPPORT_WHATSAPP` (234… format)
3. Deploy. Add your domain under **Settings → Domains**.

### 4. First run
- Go to `/admin/login`, log in, open **Events**, create your event. (The schema adds a sample "Flenjo Launch Party"; hide it from the Events page.)
- Buy a ticket yourself with a small transfer to test the full loop before announcing.

## Run locally
```bash
cp .env.example .env.local   # fill it in
npm install
npm run dev                  # http://localhost:3000
```

## Security notes
- The `service_role` key stays on the server only. Never put it in client code or share it.
- Confirm payments from your bank app or statement, **never from the screenshot alone** — fake receipts are common.
- Order pages are private links (`/order/REF?t=…`). Anyone with the link can see that order's tickets, so buyers shouldn't post them.
- Ticket codes are random 12-character codes; each checks in once.

## Upgrade path
- **Automatic confirmation:** Paystack dedicated virtual accounts or Flutterwave bank transfer can confirm payments via webhook, replacing the manual confirm step.
- **Organiser accounts:** today there is one admin password; multi-organiser accounts with payouts are the next step for a public marketplace.
