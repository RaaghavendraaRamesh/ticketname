-- Tables, constraints and row level security.

create type public.user_role as enum ('fan', 'organiser', 'staff');
create type public.ticket_status as enum ('active', 'listed', 'used', 'cancelled');
create type public.listing_status as enum ('open', 'sold', 'cancelled');
create type public.payment_method as enum ('fpx', 'card', 'ewallet');

-- No foreign key to auth.users: seeded background attendees never log in.
create table public.profiles (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 80),
  role public.user_role not null,
  -- Door staff work for one organiser and can check in that organiser's events.
  organiser_id uuid references public.profiles (id),
  check ((role = 'staff') = (organiser_id is not null))
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references public.profiles (id),
  title text not null check (char_length(title) between 1 and 80),
  artist text not null check (char_length(artist) between 1 and 80),
  venue text not null check (char_length(venue) between 1 and 120),
  description text not null check (char_length(description) <= 2000),
  poster text not null check (poster in ('pulse', 'canopy', 'moon', 'skyline')),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on public.events (organiser_id);

create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id),
  name text not null check (char_length(name) between 1 and 40),
  price_sen integer not null check (price_sen between 100 and 10000000),
  capacity integer not null check (capacity between 1 and 100000),
  sold integer not null default 0 check (sold >= 0),
  constraint sold_within_capacity check (sold <= capacity),
  unique (id, event_id)
);
create index on public.ticket_types (event_id);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  ticket_type_id uuid not null,
  owner_id uuid not null references public.profiles (id),
  face_value_sen integer not null check (face_value_sen > 0),
  status public.ticket_status not null default 'active',
  used_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'used') = (used_at is not null)),
  foreign key (ticket_type_id, event_id) references public.ticket_types (id, event_id),
  unique (id, ticket_type_id, face_value_sen)
);
create index on public.tickets (event_id, created_at desc);
create index on public.tickets (owner_id);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null,
  ticket_type_id uuid not null references public.ticket_types (id),
  face_value_sen integer not null,
  seller_id uuid not null references public.profiles (id),
  price_sen integer not null check (price_sen >= 100),
  status public.listing_status not null default 'open',
  created_at timestamptz not null default now(),
  constraint price_within_face_value check (price_sen <= face_value_sen),
  -- Keeps face_value_sen equal to the ticket's own, so the check above cannot be bypassed.
  foreign key (ticket_id, ticket_type_id, face_value_sen)
    references public.tickets (id, ticket_type_id, face_value_sen)
);
create unique index one_open_listing_per_ticket on public.listings (ticket_id) where status = 'open';
create index on public.listings (ticket_type_id);
create index on public.listings (seller_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id),
  listing_id uuid unique references public.listings (id), -- set when bought from another fan
  subtotal_sen integer not null check (subtotal_sen > 0),
  fee_sen integer not null check (fee_sen >= 0),
  total_sen integer not null generated always as (subtotal_sen + fee_sen) stored,
  payment_method public.payment_method not null,
  created_at timestamptz not null default now()
);
create index on public.orders (buyer_id);

-- One row per code ever issued. Resale cancels the old row and adds a new one.
create table public.ticket_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  ticket_id uuid not null references public.tickets (id),
  ticket_type_id uuid not null references public.ticket_types (id),
  holder_id uuid not null references public.profiles (id),
  order_id uuid not null unique references public.orders (id),
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_live_code_per_ticket on public.ticket_codes (ticket_id) where cancelled_at is null;
create index on public.ticket_codes (holder_id);

-- Helpers for policies and functions. The private schema is not exposed by the API.
create schema private;
grant usage on schema private to authenticated;

create function private.my_role() returns public.user_role
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = (select auth.uid()) $$;

create function private.my_event_ids() returns setof uuid
language sql stable security definer set search_path = '' as
$$ select id from public.events where organiser_id = (select auth.uid()) $$;

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- Privileges: read-only by default. All ticket changes go through functions.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select on public.events, public.ticket_types to anon, authenticated;
-- seller_id stays hidden: buyers do not need to know who is selling.
grant select (id, ticket_id, ticket_type_id, face_value_sen, price_sen, status, created_at)
  on public.listings to anon, authenticated;
grant select on public.profiles, public.tickets, public.ticket_codes, public.orders to authenticated;

grant insert (organiser_id, title, artist, venue, description, poster, starts_at),
      update (title, artist, venue, description, poster, starts_at)
  on public.events to authenticated;
grant insert (event_id, name, price_sen, capacity), update (name, price_sen, capacity)
  on public.ticket_types to authenticated;

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
alter table public.tickets enable row level security;
alter table public.listings enable row level security;
alter table public.orders enable row level security;
alter table public.ticket_codes enable row level security;

create policy "Events are public" on public.events for select using (true);
create policy "Organisers create their own events" on public.events for insert to authenticated
  with check (organiser_id = (select auth.uid()) and (select private.my_role()) = 'organiser');
create policy "Organisers edit their own events" on public.events for update to authenticated
  using (organiser_id = (select auth.uid())) with check (organiser_id = (select auth.uid()));

create policy "Ticket types are public" on public.ticket_types for select using (true);
create policy "Organisers add types to their events" on public.ticket_types for insert to authenticated
  with check (event_id in (select private.my_event_ids()));
create policy "Organisers edit types on their events" on public.ticket_types for update to authenticated
  using (event_id in (select private.my_event_ids()))
  with check (event_id in (select private.my_event_ids()));

create policy "Owners and the event organiser see tickets" on public.tickets for select to authenticated
  using (owner_id = (select auth.uid()) or event_id in (select private.my_event_ids()));

create policy "Only the holder sees a code" on public.ticket_codes for select to authenticated
  using (holder_id = (select auth.uid()));

create policy "Buyers see their orders" on public.orders for select to authenticated
  using (buyer_id = (select auth.uid()));

create policy "Open listings are public" on public.listings for select using (status = 'open');
create policy "Sellers and the event organiser see all listings" on public.listings for select to authenticated
  using (
    seller_id = (select auth.uid())
    or ticket_type_id in (
      select id from public.ticket_types where event_id in (select private.my_event_ids())
    )
  );

create policy "People see themselves, organisers see their attendees" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select owner_id from public.tickets where event_id in (select private.my_event_ids()))
  );

-- Dashboard totals. security_invoker applies the policies above to the reader.
create view public.event_stats with (security_invoker = true) as
select
  e.id as event_id,
  t.capacity,
  t.sold,
  (select count(*) from public.listings l join public.ticket_types tt on tt.id = l.ticket_type_id
    where tt.event_id = e.id and l.status = 'sold')::integer as resold,
  k.checked_in,
  k.revenue_sen
from public.events e
cross join lateral (
  select coalesce(sum(capacity), 0)::integer as capacity, coalesce(sum(sold), 0)::integer as sold
  from public.ticket_types where event_id = e.id
) t
cross join lateral (
  select count(*) filter (where status = 'used')::integer as checked_in,
         coalesce(sum(face_value_sen), 0)::bigint as revenue_sen
  from public.tickets where event_id = e.id
) k
where e.organiser_id = (select auth.uid());

revoke all on public.event_stats from anon, authenticated;
grant select on public.event_stats to authenticated;

alter publication supabase_realtime add table public.tickets;
