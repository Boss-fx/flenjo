-- Flenjo database schema. Run once in Supabase: SQL Editor > New query > paste > Run.

create extension if not exists pgcrypto;

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  venue text not null,
  city text not null,
  category text not null default 'Music',
  starts_at timestamptz not null,
  published boolean not null default true,
  image_url text,
  created_at timestamptz not null default now()
);

alter table events add column if not exists image_url text;
alter table events add column if not exists source_url text;

create table if not exists ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  price integer not null check (price >= 0),           -- naira
  quantity integer not null check (quantity >= 0),
  sold integer not null default 0 check (sold >= 0),   -- includes tickets held by pending orders
  sort integer not null default 0
);

do $$ begin
  create type order_status as enum ('awaiting_payment', 'paid_claimed', 'confirmed', 'rejected', 'expired');
exception when duplicate_object then null; end $$;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  view_token text not null,
  event_id uuid not null references events(id),
  buyer_name text not null,
  email text not null,
  phone text not null,
  items jsonb not null,             -- [{ticket_type_id, name, price, qty}]
  subtotal integer not null,
  fee integer not null,
  total integer not null,
  status order_status not null default 'awaiting_payment',
  receipt_path text,
  claimed_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists orders_status_idx on orders(status, created_at);

create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  order_id uuid not null references orders(id) on delete cascade,
  event_id uuid not null references events(id),
  ticket_type_name text not null,
  holder_name text not null,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

-- Row level security: the public may read published events and ticket types only.
-- Everything else goes through the server, which uses the service-role key.
alter table events enable row level security;
alter table ticket_types enable row level security;
alter table orders enable row level security;
alter table tickets enable row level security;
drop policy if exists "public read events" on events;
create policy "public read events" on events for select using (published);
drop policy if exists "public read ticket types" on ticket_types;
create policy "public read ticket types" on ticket_types for select
  using (exists (select 1 from events e where e.id = event_id and e.published));

-- Hold tickets atomically. Raises if any type does not have enough left.
create or replace function reserve_tickets(p_items jsonb) returns void
language plpgsql as $$
declare it jsonb; n int;
begin
  for it in select * from jsonb_array_elements(p_items) loop
    update ticket_types set sold = sold + (it->>'qty')::int
     where id = (it->>'ticket_type_id')::uuid and sold + (it->>'qty')::int <= quantity;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'SOLD_OUT'; end if;
  end loop;
end $$;

create or replace function release_tickets(p_items jsonb) returns void
language plpgsql as $$
declare it jsonb;
begin
  for it in select * from jsonb_array_elements(p_items) loop
    update ticket_types set sold = greatest(0, sold - (it->>'qty')::int)
     where id = (it->>'ticket_type_id')::uuid;
  end loop;
end $$;

-- Release holds on orders nobody claimed to have paid within the hold window.
create or replace function expire_stale_orders(p_minutes int) returns void
language plpgsql as $$
declare o record;
begin
  for o in select id, items from orders
            where status = 'awaiting_payment' and created_at < now() - make_interval(mins => p_minutes)
            for update skip locked loop
    perform release_tickets(o.items);
    update orders set status = 'expired', decided_at = now() where id = o.id;
  end loop;
end $$;


-- Make sure the server (service role) can use everything, whatever the project's Data API defaults are.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant select on events, ticket_types to anon, authenticated;

-- Private bucket for payment receipts.
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- Optional sample event so the site is not empty on day one. Delete when real events exist.
insert into events (slug, title, description, venue, city, category, starts_at)
values ('flenjo-launch-party', 'Flenjo Launch Party', 'Sunset set, soft drinks and good people. Our first night out together.', 'The Rooftop, Lekki', 'Lagos', 'Parties', now() + interval '14 days')
on conflict (slug) do nothing;
insert into ticket_types (event_id, name, price, quantity, sort)
select id, t.name, t.price, t.qty, t.sort from events, (values ('Regular', 5000, 200, 1), ('VIP', 15000, 40, 2)) as t(name, price, qty, sort)
where slug = 'flenjo-launch-party' and not exists (select 1 from ticket_types tt where tt.event_id = events.id);

-- ── Host sub-accounts (v1.1) ─────────────────────────────────────────────────
-- Hosts sign in with an emailed link and request a checkout for each event,
-- choosing the bank account Flenjo pays their ticket sales into. Buyers still
-- pay Flenjo's account; the event stays hidden until the team approves it.
alter table events add column if not exists sales_paused boolean not null default false;

create table if not exists hosts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  brand text not null default '',
  phone text not null,
  payout_bank text not null default '',
  payout_name text not null default '',
  payout_number text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists hosts_email_idx on hosts(lower(email));
alter table hosts add column if not exists password_hash text not null default '';

create table if not exists listings (
  event_id uuid primary key references events(id) on delete cascade,
  host_id uuid not null references hosts(id) on delete cascade,
  payout_bank text not null,
  payout_name text not null,
  payout_number text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '',
  paid_out integer not null default 0,         -- naira Flenjo has already sent to the host
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists listings_host_idx on listings(host_id);

alter table hosts enable row level security;     -- no public policies: server only
alter table listings enable row level security;
grant all on hosts, listings to service_role;

-- Public bucket for flyers hosts upload.
insert into storage.buckets (id, name, public) values ('flyers', 'flyers', true)
on conflict (id) do nothing;
