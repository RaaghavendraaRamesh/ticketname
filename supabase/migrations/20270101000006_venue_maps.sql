-- Seat maps for nine more venues. Publish the matching app version before the next demo reset:
-- an earlier version cannot draw the new layouts.

alter table public.events drop constraint events_layout_check;
alter table public.events add constraint events_layout_check check (layout in (
  'national_stadium', 'unifi_arena', 'stadium_merdeka', 'stadium_negara', 'zepp_kl', 'mega_star_arena', 'istana_budaya', 'dewan_filharmonik', 'arena_of_stars', 'spice_arena', 'sultan_ibrahim_stadium'
));

-- Illustrative: these are not the venues' official plans. Drawn by lib/layouts.ts.
insert into public.layout_sections
select layout, prefix || n, tier, seat_rows, row_seats
from (values
  ('stadium_merdeka', 'F', 1, 1, 6, 20, 16),
  ('stadium_merdeka', '', 2, 103, 119, 20, 24),
  ('stadium_merdeka', '', 3, 203, 219, 16, 32),
  ('stadium_negara', '', 1, 101, 112, 8, 20),
  ('stadium_negara', '', 2, 201, 216, 18, 24),
  ('spice_arena', 'F', 1, 1, 6, 15, 16),
  ('spice_arena', '', 2, 103, 115, 12, 22),
  ('spice_arena', '', 3, 203, 219, 14, 24),
  ('sultan_ibrahim_stadium', '', 1, 101, 120, 20, 30),
  ('sultan_ibrahim_stadium', '', 2, 201, 220, 14, 32),
  ('sultan_ibrahim_stadium', '', 3, 301, 320, 20, 36),
  ('zepp_kl', '', 1, 101, 103, 16, 16),
  ('zepp_kl', '', 2, 201, 203, 16, 18),
  ('zepp_kl', '', 3, 301, 304, 8, 24),
  ('mega_star_arena', '', 1, 101, 104, 15, 18),
  ('mega_star_arena', '', 2, 201, 205, 18, 20),
  ('mega_star_arena', '', 3, 301, 305, 20, 20),
  ('istana_budaya', '', 1, 101, 103, 16, 16),
  ('istana_budaya', '', 2, 201, 203, 8, 16),
  ('istana_budaya', '', 3, 301, 303, 6, 16),
  ('dewan_filharmonik', '', 1, 101, 103, 18, 10),
  ('dewan_filharmonik', '', 2, 201, 203, 8, 10),
  ('dewan_filharmonik', '', 3, 301, 302, 4, 14),
  ('arena_of_stars', '', 1, 101, 105, 15, 16),
  ('arena_of_stars', '', 2, 201, 206, 16, 20),
  ('arena_of_stars', '', 3, 301, 307, 18, 22)
) l(layout, prefix, tier, first_section, last_section, seat_rows, row_seats)
cross join lateral generate_series(first_section, last_section) n;

-- As before, and events at these venues have numbered seats.
create or replace function public.reset_demo() returns void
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
      ('b7', 'Future Makers Summit', 'Twenty speakers', 'Kuala Lumpur Convention Centre', 'business', 'summit', 48, '09:00', 3, 25000, 250, 12, 60000, 50, 3,
       'One day of talks and workshops for people building companies in Malaysia. Lunch is included.'),
      ('b8', 'Inkfest Comic and Toy Fair', '150 artists and makers', 'MITEC, Kuala Lumpur', 'exhibition', 'expo', 22, '10:00', 14, 2500, 300, 47, 8000, 50, 19,
       'Meet the artists, trade toys and watch live drawing battles all day.'),
      ('b9', 'Lap of Lights Night Run', '5 km and 10 km', 'Sepang International Circuit, Selangor', 'sports', 'run', 36, '19:30', 2, 6500, 250, 16, 9500, 150, 11,
       'Run the racing circuit after dark. Every runner gets a light band, a shirt and a medal.'),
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

  -- Events with numbered seats. Each price is for one level of the layout, best seats first.
  for v_event in
    select * from (values
      ('b1', 'Pesta Suara Kota', 'Eight local bands', 'Stadium Merdeka, Kuala Lumpur', 'festival', 'skyline', 26, '16:00', 12, 'stadium_merdeka', array[25800, 14800, 9800], 60,
       'Eight bands and one open-air stage in the middle of the city. Gates open at 3 pm.'),
      ('b2', 'Smash City Open', 'Top club pairs', 'Stadium Negara, Kuala Lumpur', 'sports', 'court', 19, '10:00', 30, 'stadium_negara', array[9000, 4500], 60,
       'A full day of doubles badminton, from the first round to the final.'),
      ('b3', 'Static Season', 'Ombak Statik', 'Zepp Kuala Lumpur', 'concert', 'pulse:150', 9, '20:30', 34, 'zepp_kl', array[23800, 19800, 15800], 90,
       'Loud guitars, slow songs and a new album played live for the first time.'),
      ('b4', 'Laugh Lah! Gala', 'Six stand-up comics', 'Mega Star Arena, Kuala Lumpur', 'arts', 'mic', 16, '20:30', 21, 'mega_star_arena', array[18800, 12800, 7800], 80,
       'Six comics, ten minutes each and one very brave host. In English and Malay. Ages 18 and up.'),
      ('b5', 'Puteri Bayu: The Musical', 'Teater Layar Emas', 'Istana Budaya, Kuala Lumpur', 'arts', 'moon:70', 40, '20:30', 4, 'istana_budaya', array[22800, 14800, 8800], 30,
       'A princess, a storm and a promise, told with a live orchestra and a cast of forty.'),
      ('b6', 'Rain Over the Delta', 'Nusa Chamber Players', 'Dewan Filharmonik PETRONAS, Kuala Lumpur', 'concert', 'strings', 30, '20:00', 18, 'dewan_filharmonik', array[18500, 12500, 9500], 480,
       'New music for strings and sape, inspired by the monsoon. Latecomers are seated at the interval.'),
      ('b10', 'Golden Voices Above the Clouds', 'Madam Seri and friends', 'Arena of Stars, Genting Highlands', 'concert', 'arena:200', 54, '20:00', 25, 'arena_of_stars', array[38800, 28800, 19800], 70,
       'An evening of classic ballads in the highlands. Bring a jacket.'),
      ('b11', 'Island Beats Weekender', 'Twelve DJs', 'SPICE Arena, Penang', 'festival', 'canopy:150', 61, '17:00', 1, 'spice_arena', array[25800, 18800, 13800], 20,
       'Twelve DJs, one huge light show and food from across the island.'),
      ('b12', 'Southern Charity Cup', 'Legends XI and Johor Stars XI', 'Sultan Ibrahim Stadium, Iskandar Puteri', 'sports', 'pitch', 33, '20:45', 16, 'sultan_ibrahim_stadium', array[10000, 6000, 3000], 60,
       'A friendly football match that raises money for school sports.')
    ) e(key, title, artist, venue, category, poster, in_days, at, launched_days_ago, layout, prices, sold, description)
  loop
    v_event_id := ('00000000-0000-4000-8000-' || lpad(v_event.key, 12, '0'))::uuid;
    insert into public.events (id, organiser_id, title, artist, venue, description, poster, category, layout, starts_at, created_at)
    values (v_event_id, c_organiser, v_event.title, v_event.artist, v_event.venue,
            v_event.description || ' All seats are numbered. A fictional event for this demo.', v_event.poster, v_event.category, v_event.layout,
            (v_today + make_interval(days => v_event.in_days) + v_event.at::time) at time zone 'Asia/Kuala_Lumpur',
            now() - make_interval(days => v_event.launched_days_ago));

    insert into public.ticket_types (event_id, name, tier, price_sen, capacity)
    select v_event_id, l.name, l.tier, v_event.prices[l.tier], private.tier_seats(l.layout, l.tier::smallint)
    from (values
      ('stadium_merdeka', 1, 'Field'), ('stadium_merdeka', 2, 'Lower terrace'), ('stadium_merdeka', 3, 'Upper terrace'),
      ('stadium_negara', 1, 'Courtside'), ('stadium_negara', 2, 'Arena stand'),
      ('zepp_kl', 1, 'Front hall'), ('zepp_kl', 2, 'Rear hall'), ('zepp_kl', 3, 'Balcony'),
      ('mega_star_arena', 1, 'VIP'), ('mega_star_arena', 2, 'Gold'), ('mega_star_arena', 3, 'Silver'),
      ('istana_budaya', 1, 'Orchestra'), ('istana_budaya', 2, 'Grand circle'), ('istana_budaya', 3, 'Upper circle'),
      ('dewan_filharmonik', 1, 'Main hall'), ('dewan_filharmonik', 2, 'Terrace'), ('dewan_filharmonik', 3, 'Gallery'),
      ('arena_of_stars', 1, 'Platinum'), ('arena_of_stars', 2, 'Crystal'), ('arena_of_stars', 3, 'Classic'),
      ('spice_arena', 1, 'Arena floor'), ('spice_arena', 2, 'Lower bowl'), ('spice_arena', 3, 'Upper bowl'),
      ('sultan_ibrahim_stadium', 1, 'Lower stand'), ('sultan_ibrahim_stadium', 2, 'Middle stand'), ('sultan_ibrahim_stadium', 3, 'Upper stand')
    ) l(layout, tier, name)
    where l.layout = v_event.layout;

    -- Past sales, scattered by a hash and mostly in the better seats.
    for v_type in
      select tt.id, s.section, r as seat_row, n as seat_number
      from public.ticket_types tt
      join public.layout_sections s on s.layout = v_event.layout and s.tier = tt.tier
      cross join lateral generate_series(1, s.seat_rows) r
      cross join lateral generate_series(1, s.row_seats) n
      where tt.event_id = v_event_id
      order by abs(hashtext(concat_ws('-', v_event_id, s.section, r, n))::bigint) * s.tier
      limit v_event.sold
    loop
      perform private.issue_ticket(
        v_type.id, v_fans[1 + floor(random() * array_length(v_fans, 1))::integer], 'fpx',
        now() - random() * make_interval(days => v_event.launched_days_ago),
        v_type.section, v_type.seat_row, v_type.seat_number
      );
    end loop;
  end loop;
end $$;
