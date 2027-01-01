-- Event categories, and demo events at well-known Malaysian venues.
-- Safe to run before or after the matching app version is deployed.

alter table public.events add column category text not null default 'concert'
  check (category in ('concert', 'festival', 'arts', 'sports', 'exhibition', 'business'));
grant insert (category), update (category) on public.events to authenticated;

-- A poster is an artwork name, with an optional colour shift in degrees: 'pulse' or 'pulse:150'.
alter table public.events drop constraint events_poster_check;
alter table public.events add constraint events_poster_check check (poster ~ '^[a-z]+(:[0-9]{1,3})?$');

-- As before, and saves the category. A new event may use a seating layout. Its ticket types are the
-- layout's tiers, and their capacity is always the number of seats.
create or replace function public.save_event(p_event_id uuid, p_event jsonb, p_types jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_event_id uuid := p_event_id;
  v_layout text := p_event->>'layout';
  v_type record;
begin
  if v_event_id is null then
    insert into public.events (organiser_id, title, artist, venue, description, poster, starts_at, layout, category)
    values (auth.uid(), p_event->>'title', p_event->>'artist', p_event->>'venue',
            p_event->>'description', p_event->>'poster', (p_event->>'starts_at')::timestamptz, v_layout,
            coalesce(p_event->>'category', 'concert'))
    returning id into v_event_id;
  else
    update public.events set
      title = p_event->>'title', artist = p_event->>'artist', venue = p_event->>'venue',
      description = p_event->>'description', poster = p_event->>'poster',
      starts_at = (p_event->>'starts_at')::timestamptz,
      category = coalesce(p_event->>'category', category)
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

alter function public.reset_demo() rename to seed_seated;
alter function public.seed_seated() set schema private;

create function public.reset_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare
  c_organiser constant uuid := '00000000-0000-4000-8000-000000000003';
  v_today constant timestamp := date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur');
  v_fans uuid[];
  v_event record;
  v_event_id uuid;
  v_type record;
begin
  perform private.seed_seated();
  update public.events set category = 'festival' where id = '00000000-0000-4000-8000-0000000000a2';
  update public.events set category = 'arts' where id = '00000000-0000-4000-8000-0000000000a3';

  select array_agg(id) into v_fans from public.profiles
  where role = 'fan' and id::text not like '00000000-%';

  -- Fictional events. Each has a small ticket allocation, which keeps a reset quick.
  for v_event in
    select * from (values
      ('b1', 'Pesta Suara Kota', 'Eight local bands', 'Stadium Merdeka, Kuala Lumpur', 'festival', 'skyline', 26, '16:00', 12, 9800, 300, 44, 19800, 60, 21,
       'Eight bands and one open-air stage in the middle of the city. Gates open at 3 pm.'),
      ('b2', 'Smash City Open', 'Top club pairs', 'Stadium Negara, Kuala Lumpur', 'sports', 'court', 19, '10:00', 30, 4500, 120, 52, 9000, 40, 26,
       'A full day of doubles badminton, from the first round to the final.'),
      ('b3', 'Static Season', 'Ombak Statik', 'Zepp Kuala Lumpur', 'concert', 'pulse:150', 9, '20:30', 34, 15800, 60, 54, 23800, 20, 18,
       'Loud guitars, slow songs and a new album played live for the first time.'),
      ('b4', 'Laugh Lah! Gala', 'Six stand-up comics', 'Mega Star Arena, Kuala Lumpur', 'arts', 'mic', 16, '20:30', 21, 7800, 90, 58, 12800, 30, 20,
       'Six comics, ten minutes each and one very brave host. In English and Malay. Ages 18 and up.'),
      ('b5', 'Puteri Bayu: The Musical', 'Teater Layar Emas', 'Istana Budaya, Kuala Lumpur', 'arts', 'moon:70', 40, '20:30', 4, 8800, 200, 9, 22800, 60, 5,
       'A princess, a storm and a promise, told with a live orchestra and a cast of forty.'),
      ('b6', 'Rain Over the Delta', 'Nusa Chamber Players', 'Dewan Filharmonik PETRONAS, Kuala Lumpur', 'concert', 'strings', 30, '20:00', 18, 9500, 100, 31, 18500, 40, 14,
       'New music for strings and sape, inspired by the monsoon. Latecomers are seated at the interval.'),
      ('b7', 'Future Makers Summit', 'Twenty speakers', 'Kuala Lumpur Convention Centre', 'business', 'summit', 48, '09:00', 3, 25000, 250, 12, 60000, 50, 3,
       'One day of talks and workshops for people building companies in Malaysia. Lunch is included.'),
      ('b8', 'Inkfest Comic and Toy Fair', '150 artists and makers', 'MITEC, Kuala Lumpur', 'exhibition', 'expo', 22, '10:00', 14, 2500, 300, 47, 8000, 50, 19,
       'Meet the artists, trade toys and watch live drawing battles all day.'),
      ('b9', 'Lap of Lights Night Run', '5 km and 10 km', 'Sepang International Circuit, Selangor', 'sports', 'run', 36, '19:30', 2, 6500, 250, 16, 9500, 150, 11,
       'Run the racing circuit after dark. Every runner gets a light band, a shirt and a medal.'),
      ('b10', 'Golden Voices Above the Clouds', 'Madam Seri and friends', 'Arena of Stars, Genting Highlands', 'concert', 'arena:200', 54, '20:00', 25, 19800, 80, 41, 38800, 30, 22,
       'An evening of classic ballads in the highlands. Bring a jacket.'),
      ('b11', 'Island Beats Weekender', 'Twelve DJs', 'SPICE Arena, Penang', 'festival', 'canopy:150', 61, '17:00', 1, 13800, 300, 8, 25800, 60, 4,
       'Twelve DJs, two rooms and food from across the island.'),
      ('b12', 'Southern Charity Cup', 'Legends XI and Johor Stars XI', 'Sultan Ibrahim Stadium, Iskandar Puteri', 'sports', 'pitch', 33, '20:45', 16, 3000, 200, 38, 10000, 40, 12,
       'A friendly football match that raises money for school sports.'),
      ('b13', 'Kopi and Kraf Fair', '80 roasters and makers', 'Sabah International Convention Centre, Kota Kinabalu', 'exhibition', 'expo:160', 44, '10:00', 5, 1500, 250, 13, 4500, 50, 6,
       'Taste coffee grown in Sabah, then learn to weave, carve and print.'),
      ('b14', 'Small Business, Big Ideas', 'Ten local founders', 'Borneo Convention Centre Kuching, Sarawak', 'business', 'summit:140', 52, '09:30', 11, 8000, 150, 17, 18000, 30, 6,
       'Practical talks on money, marketing and hiring from people who run shops, farms and apps.')
    ) e(key, title, artist, venue, category, poster, in_days, at, launched_days_ago,
        price, capacity, sold, premium_price, premium_capacity, premium_sold, description)
  loop
    v_event_id := ('00000000-0000-4000-8000-' || lpad(v_event.key, 12, '0'))::uuid;
    insert into public.events (id, organiser_id, title, artist, venue, description, poster, category, starts_at, created_at)
    values (v_event_id, c_organiser, v_event.title, v_event.artist, v_event.venue,
            v_event.description || ' A fictional event for this demo.', v_event.poster, v_event.category,
            (v_today + make_interval(days => v_event.in_days) + v_event.at::time) at time zone 'Asia/Kuala_Lumpur',
            now() - make_interval(days => v_event.launched_days_ago));

    for v_type in
      insert into public.ticket_types (event_id, name, price_sen, capacity)
      values (v_event_id, 'Standard', v_event.price, v_event.capacity),
             (v_event_id, 'Premium', v_event.premium_price, v_event.premium_capacity)
      returning id, name
    loop
      for i in 1..(case v_type.name when 'Standard' then v_event.sold else v_event.premium_sold end) loop
        perform private.issue_ticket(
          v_type.id, v_fans[1 + floor(random() * array_length(v_fans, 1))::integer], 'fpx',
          now() - random() * make_interval(days => v_event.launched_days_ago)
        );
      end loop;
    end loop;
  end loop;
end $$;

revoke execute on function public.reset_demo(), private.seed_seated() from public, anon, authenticated, service_role;
grant execute on function public.reset_demo() to service_role;

notify pgrst, 'reload schema';
