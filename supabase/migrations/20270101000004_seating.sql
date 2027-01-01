-- Reserved seating. Safe to run before the matching app version is deployed:
-- every function still accepts the calls the earlier version makes.

alter table public.events add column layout text check (layout in ('national_stadium', 'unifi_arena'));

-- The sections on sale in each layout. Each tier is sold as one ticket type.
-- Illustrative: these are not the venues' official plans. Drawn by lib/layouts.ts.
create table public.layout_sections (
  layout text not null,
  section text not null,
  tier smallint not null,
  seat_rows smallint not null,
  row_seats smallint not null,
  primary key (layout, section)
);

insert into public.layout_sections
select layout, prefix || n, tier, seat_rows, row_seats
from (values
  ('national_stadium', 'F', 1, 1, 6, 20, 20),
  ('national_stadium', '', 2, 103, 119, 20, 30),
  ('national_stadium', '', 3, 203, 219, 16, 32),
  ('national_stadium', '', 4, 303, 319, 24, 36),
  ('unifi_arena', 'F', 1, 1, 6, 15, 16),
  ('unifi_arena', '', 2, 103, 115, 14, 22),
  ('unifi_arena', '', 3, 203, 219, 16, 24)
) l(layout, prefix, tier, first_section, last_section, seat_rows, row_seats)
cross join lateral generate_series(first_section, last_section) n;

revoke all on public.layout_sections from anon, authenticated;
grant all on public.layout_sections to service_role;
alter table public.layout_sections enable row level security;

alter table public.ticket_types add column tier smallint, add unique (event_id, tier);

alter table public.tickets
  add column section text, add column seat_row smallint, add column seat_number smallint,
  add constraint whole_seat check (num_nulls(section, seat_row, seat_number) in (0, 3)),
  -- One ticket per seat, whoever asks and however many ask at once.
  add constraint one_ticket_per_seat unique (event_id, section, seat_row, seat_number);

-- Copied from the ticket so buyers can see which seat is for sale.
alter table public.listings
  add column section text, add column seat_row smallint, add column seat_number smallint;

grant select (section, seat_row, seat_number) on public.listings to anon, authenticated;
grant insert (layout) on public.events to authenticated;
grant insert (tier) on public.ticket_types to authenticated;

-- What the seat map shows: which seats are gone, never who has them.
create function public.section_availability(p_event_id uuid)
returns table (section text, tier smallint, seat_rows smallint, row_seats smallint, taken integer)
language sql stable security definer set search_path = '' as $$
  select s.section, s.tier, s.seat_rows, s.row_seats, count(t.id)::integer
  from public.events e
  join public.layout_sections s on s.layout = e.layout
  left join public.tickets t on t.event_id = e.id and t.section = s.section
  where e.id = p_event_id
  group by s.layout, s.section
  order by s.tier, s.section
$$;

create function public.taken_seats(p_event_id uuid, p_section text)
returns table (seat_row smallint, seat_number smallint)
language sql stable security definer set search_path = '' as $$
  select seat_row, seat_number from public.tickets where event_id = p_event_id and section = p_section
$$;

drop function private.issue_ticket(uuid, uuid, public.payment_method, timestamptz);
create function private.issue_ticket(
  p_type_id uuid, p_buyer_id uuid, p_method public.payment_method, p_at timestamptz default now(),
  p_section text default null, p_row integer default null, p_seat integer default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_type public.ticket_types;
  v_ticket_id uuid;
  v_order_id uuid;
begin
  -- The update locks the row, so the capacity test is always made on the latest count.
  update public.ticket_types set sold = sold + 1
  where id = p_type_id and sold < capacity
  returning * into v_type;
  if not found then
    return null;
  end if;

  if v_type.tier is null then
    if num_nonnulls(p_section, p_row, p_seat) > 0 then
      raise exception 'This event does not have numbered seats.';
    end if;
  elsif not exists (
    select 1 from public.events e join public.layout_sections s on s.layout = e.layout
    where e.id = v_type.event_id and s.tier = v_type.tier and s.section = p_section
      and p_row between 1 and s.seat_rows and p_seat between 1 and s.row_seats
  ) then
    raise exception 'Choose a seat for this ticket.';
  end if;

  insert into public.tickets (event_id, ticket_type_id, owner_id, face_value_sen, created_at, section, seat_row, seat_number)
  values (v_type.event_id, v_type.id, p_buyer_id, v_type.price_sen, p_at, p_section, p_row, p_seat)
  returning id into v_ticket_id;

  v_order_id := private.create_order(p_buyer_id, null, v_type.price_sen, p_method, p_at);

  insert into public.ticket_codes (ticket_id, ticket_type_id, holder_id, order_id, created_at)
  values (v_ticket_id, v_type.id, p_buyer_id, v_order_id, p_at);

  return v_order_id;
end $$;

drop function public.buy_ticket(uuid, integer, public.payment_method);
create function public.buy_ticket(
  p_ticket_type_id uuid, p_price_sen integer, p_payment_method public.payment_method,
  p_section text default null, p_row integer default null, p_seat integer default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer_id uuid := private.require_fan();
  v_type public.ticket_types;
  v_order_id uuid;
begin
  select * into v_type from public.ticket_types where id = p_ticket_type_id for update;
  if not found then
    raise exception 'This ticket type no longer exists.';
  end if;
  perform private.require_on_sale(v_type.event_id);
  if v_type.price_sen is distinct from p_price_sen then
    raise exception 'The price has changed. Go back to the event to see the new price.';
  end if;

  begin
    v_order_id := private.issue_ticket(p_ticket_type_id, v_buyer_id, p_payment_method, now(), p_section, p_row, p_seat);
  exception when unique_violation then
    raise exception 'Someone just took that seat. You have not been charged. Go back and choose another.';
  end;
  if v_order_id is null then
    raise exception 'Sold out. Someone bought the last ticket.';
  end if;
  return v_order_id;
end $$;

-- As before, and copies the seat to the listing.
create or replace function public.list_ticket(p_ticket_id uuid, p_price_sen integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_seller_id uuid := private.require_fan();
  v_ticket public.tickets;
  v_listing_id uuid;
begin
  select * into v_ticket from public.tickets where id = p_ticket_id and owner_id = v_seller_id for update;
  if not found then
    raise exception 'This ticket is not yours to sell.';
  end if;
  if v_ticket.status <> 'active' then
    raise exception 'Only an active ticket can be listed. This one is %.', v_ticket.status;
  end if;
  perform private.require_on_sale(v_ticket.event_id);

  -- The price_within_face_value constraint rejects a price above face value.
  insert into public.listings (ticket_id, ticket_type_id, face_value_sen, seller_id, price_sen, section, seat_row, seat_number)
  values (v_ticket.id, v_ticket.ticket_type_id, v_ticket.face_value_sen, v_seller_id, p_price_sen,
          v_ticket.section, v_ticket.seat_row, v_ticket.seat_number)
  returning id into v_listing_id;

  update public.tickets set status = 'listed' where id = v_ticket.id;
  return v_listing_id;
end $$;

-- As before, and tells door staff the seat.
create or replace function public.check_in(p_event_id uuid, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_code public.ticket_codes;
  v_ticket public.tickets;
begin
  if not exists (
    select 1 from public.events e join public.profiles p on p.id = auth.uid()
    where e.id = p_event_id
      and ((p.role = 'organiser' and e.organiser_id = p.id)
        or (p.role = 'staff' and e.organiser_id = p.organiser_id))
  ) then
    raise exception 'You cannot check in tickets for this event.';
  end if;

  -- Typed codes may have capitals, spaces or dashes.
  select * into v_code from public.ticket_codes
  where code = lower(regexp_replace(p_code, '[\s-]', '', 'g'));
  if not found then
    return jsonb_build_object('result', 'not_found');
  end if;

  select * into v_ticket from public.tickets where id = v_code.ticket_id for update;
  if v_ticket.event_id <> p_event_id then
    return jsonb_build_object('result', 'wrong_event');
  end if;

  -- Read again after taking the lock: the ticket may have just been resold.
  select * into v_code from public.ticket_codes where id = v_code.id;
  if v_code.cancelled_at is not null then
    return jsonb_build_object('result', 'resold');
  end if;
  if v_ticket.status <> 'active' then
    return jsonb_build_object('result', v_ticket.status, 'used_at', v_ticket.used_at);
  end if;

  update public.tickets set status = 'used', used_at = now() where id = v_ticket.id;
  return jsonb_strip_nulls(jsonb_build_object(
    'result', 'valid',
    'name', (select name from public.profiles where id = v_ticket.owner_id),
    'ticket_type', (select name from public.ticket_types where id = v_ticket.ticket_type_id),
    'section', v_ticket.section, 'seat_row', v_ticket.seat_row, 'seat_number', v_ticket.seat_number
  ));
end $$;

-- As before, and a new event may use a seating layout. Its ticket types are the
-- layout's tiers, and their capacity is always the number of seats.
create or replace function public.save_event(p_event_id uuid, p_event jsonb, p_types jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_event_id uuid := p_event_id;
  v_layout text := p_event->>'layout';
  v_type record;
begin
  if v_event_id is null then
    insert into public.events (organiser_id, title, artist, venue, description, poster, starts_at, layout)
    values (auth.uid(), p_event->>'title', p_event->>'artist', p_event->>'venue',
            p_event->>'description', p_event->>'poster', (p_event->>'starts_at')::timestamptz, v_layout)
    returning id into v_event_id;
  else
    update public.events set
      title = p_event->>'title', artist = p_event->>'artist', venue = p_event->>'venue',
      description = p_event->>'description', poster = p_event->>'poster',
      starts_at = (p_event->>'starts_at')::timestamptz
    where id = v_event_id
    returning layout into v_layout;
    if not found then
      raise exception 'You can only edit your own events.';
    end if;
  end if;

  for v_type in select * from jsonb_to_recordset(p_types) as x(id uuid, name text, price_sen integer, capacity integer, tier smallint)
  loop
    if v_type.id is null then
      if (v_layout is null) <> (v_type.tier is null) then
        raise exception 'Ticket types must match the seating layout.';
      end if;
      insert into public.ticket_types (event_id, name, price_sen, capacity, tier)
      values (v_event_id, v_type.name, v_type.price_sen,
              case when v_layout is null then v_type.capacity else private.tier_seats(v_layout, v_type.tier) end,
              v_type.tier);
    else
      update public.ticket_types
      set name = v_type.name, price_sen = v_type.price_sen,
          capacity = case when tier is null then v_type.capacity else capacity end
      where id = v_type.id and event_id = v_event_id;
      if not found then
        raise exception 'That ticket type does not belong to this event.';
      end if;
    end if;
  end loop;

  if not exists (select 1 from public.ticket_types where event_id = v_event_id) then
    raise exception 'Add at least one ticket type.';
  end if;
  return v_event_id;
end $$;

create function private.tier_seats(p_layout text, p_tier smallint) returns integer
language sql stable security definer set search_path = '' as $$
  select sum(seat_rows * row_seats)::integer from public.layout_sections where layout = p_layout and tier = p_tier
$$;

-- Adds two seated events to the demo data.
alter table public.events drop constraint events_poster_check;
alter table public.events add constraint events_poster_check
  check (poster in ('pulse', 'canopy', 'moon', 'skyline', 'stadium', 'arena'));

alter function public.reset_demo() rename to seed_general_admission;
alter function public.seed_general_admission() set schema private;

create function public.reset_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare
  c_organiser constant uuid := '00000000-0000-4000-8000-000000000003';
  c_stadium constant uuid := '00000000-0000-4000-8000-0000000000a4';
  c_arena constant uuid := '00000000-0000-4000-8000-0000000000a5';
  v_today constant timestamp := date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur');
  v_fans uuid[];
  v_sale record;
begin
  perform private.seed_general_admission();

  insert into public.events (id, organiser_id, title, artist, venue, description, poster, layout, starts_at, created_at) values
    (c_arena, c_organiser, 'Kelip Kota Live', 'Kelip Kota', 'Unifi Arena, Bukit Jalil',
     'Kelip Kota bring their full light show indoors for one night. Doors open at 6:30 pm. All seats are numbered. A fictional event for this demo.',
     'arena', 'unifi_arena', (v_today + interval '45 days 20 hours') at time zone 'Asia/Kuala_Lumpur', now() - interval '20 days'),
    (c_stadium, c_organiser, 'Gema Raksasa', 'Arus Senja', 'TM National Stadium, Bukit Jalil',
     'Arus Senja play their biggest show yet, with a full band and choir. Gates open at 5 pm. All seats are numbered. A fictional event for this demo.',
     'stadium', 'national_stadium', (v_today + interval '75 days 20 hours 30 minutes') at time zone 'Asia/Kuala_Lumpur', now() - interval '20 days');

  insert into public.ticket_types (event_id, name, tier, price_sen, capacity)
  select event_id, name, tier, price_sen,
         private.tier_seats(case event_id when c_stadium then 'national_stadium' else 'unifi_arena' end, tier::smallint)
  from (values
    (c_stadium, 'Floor', 1, 68800), (c_stadium, 'Level 1', 2, 48800),
    (c_stadium, 'Level 2', 3, 32800), (c_stadium, 'Level 3', 4, 16800),
    (c_arena, 'Floor', 1, 45800), (c_arena, 'Level 1', 2, 29800), (c_arena, 'Level 2', 3, 16800)
  ) t(event_id, name, tier, price_sen);

  select array_agg(id) into v_fans from public.profiles
  where role = 'fan' and id::text not like '00000000-%';

  -- Past sales: section F2 sold out and a few seats elsewhere. Kept to about a thousand
  -- because the live dashboard feed has to process every ticket after a reset.
  for v_sale in
    select tt.id as type_id, s.section, r, n
    from public.events e
    join public.ticket_types tt on tt.event_id = e.id
    join public.layout_sections s on s.layout = e.layout and s.tier = tt.tier
    cross join lateral generate_series(1, s.seat_rows) r
    cross join lateral generate_series(1, s.row_seats) n
    -- A hash gives every seat its own chance. random() would be tested once per section.
    where mod(abs(hashtext(concat_ws('-', e.id, s.section, r, n))), 100)
      < case when s.section = 'F2' then 100 when s.tier = 1 then 8 when s.tier = 2 then 1 else 0 end
  loop
    perform private.issue_ticket(
      v_sale.type_id, v_fans[1 + floor(random() * array_length(v_fans, 1))::integer], 'fpx',
      now() - random() * interval '18 days' - interval '2 hours', v_sale.section, v_sale.r, v_sale.n
    );
  end loop;

  -- One resale seat at each, both in the sold-out section.
  with listed as (
    insert into public.listings (ticket_id, ticket_type_id, face_value_sen, seller_id, price_sen, section, seat_row, seat_number)
    select id, ticket_type_id, face_value_sen, owner_id, face_value_sen - 3000, section, seat_row, seat_number
    from public.tickets
    where event_id in (c_stadium, c_arena) and section = 'F2' and seat_row = 4 and seat_number = 9
    returning ticket_id
  )
  update public.tickets set status = 'listed' where id in (select ticket_id from listed);
end $$;

revoke execute on function
  private.issue_ticket(uuid, uuid, public.payment_method, timestamptz, text, integer, integer),
  private.tier_seats(text, smallint), private.seed_general_admission(),
  public.section_availability(uuid), public.taken_seats(uuid, text),
  public.buy_ticket(uuid, integer, public.payment_method, text, integer, integer), public.reset_demo()
from public, anon, authenticated, service_role;
grant execute on function public.section_availability(uuid), public.taken_seats(uuid, text) to anon, authenticated;
grant execute on function public.buy_ticket(uuid, integer, public.payment_method, text, integer, integer),
  private.tier_seats(text, smallint) to authenticated;
grant execute on function public.reset_demo() to service_role;

notify pgrst, 'reload schema';
