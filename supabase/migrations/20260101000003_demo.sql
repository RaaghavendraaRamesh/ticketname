-- Demo data. reset_demo() wipes every table and restores the starting state.
-- Only the server's secret key can call it. The four logins are created by the app.

create function public.reset_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare
  c_organiser constant uuid := '00000000-0000-4000-8000-000000000003';
  c_lorong constant uuid := '00000000-0000-4000-8000-0000000000a1';
  c_rimba constant uuid := '00000000-0000-4000-8000-0000000000a2';
  c_wau constant uuid := '00000000-0000-4000-8000-0000000000a3';
  v_today constant timestamp := date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur');
  v_fans uuid[];
  v_sale record;
begin
  truncate public.ticket_codes, public.orders, public.listings, public.tickets,
           public.ticket_types, public.events, public.profiles;

  insert into public.profiles (id, name, role, organiser_id) values
    ('00000000-0000-4000-8000-000000000001', 'Ali', 'fan', null),
    ('00000000-0000-4000-8000-000000000002', 'Siti', 'fan', null),
    (c_organiser, 'Organiser', 'organiser', null),
    ('00000000-0000-4000-8000-000000000004', 'Door Staff', 'staff', c_organiser);

  with fans as (
    insert into public.profiles (id, name, role)
    select gen_random_uuid(), name, 'fan'
    from unnest(array[
      'Aina Rahimi', 'Farid Osman', 'Tan Mei Yee', 'Kavitha Selvan', 'Hafiz Baharin', 'Lim Jia Hao',
      'Nurul Izzati', 'Prakash Maniam', 'Wong Wei Ling', 'Syafiq Zulhairi', 'Devi Murugan', 'Amirul Hakim',
      'Chong Kai Wen', 'Sofea Kamal', 'Daniel Pereira', 'Priya Nair', 'Izzat Roslan', 'Ng Shu Min',
      'Balqis Yusof', 'Arjun Pillai', 'Lee Zhi Xuan', 'Haziq Anuar', 'Melissa Gomes', 'Faris Iskandar',
      'Goh Pei Shan', 'Liyana Hashim', 'Vikram Raj', 'Teoh Yong Jie', 'Marina Sulaiman', 'Joshua Anding'
    ]) name
    returning id
  )
  select array_agg(id order by random()) into v_fans from fans;

  insert into public.events (id, organiser_id, title, artist, venue, description, poster, starts_at, created_at) values
    (c_lorong, c_organiser, 'Last Train Home', 'Lorong Lights', 'Dewan Cahaya, Kuala Lumpur',
     'Lorong Lights play their late-night synth album from start to finish in a 120-person room. Doors open at 7:30 pm. Standing on the floor, seats on the balcony.',
     'pulse', (v_today + interval '12 days 20 hours 30 minutes') at time zone 'Asia/Kuala_Lumpur', now() - interval '40 days'),
    (c_rimba, c_organiser, 'Rimbalaya Festival', 'Kabus, Anak Sungai and 12 more', 'Padang Angsana, Kuala Lumpur',
     'One day, two stages and fourteen acts under the trees. Gates open at 1 pm. Food stalls, free water points and a covered rest area on site.',
     'canopy', (v_today + interval '33 days 14 hours') at time zone 'Asia/Kuala_Lumpur', now() - interval '30 days'),
    (c_wau, c_organiser, 'The Kite and the Moon', 'Sanggar Seri Angin', 'Panggung Purnama, Kuala Lumpur',
     'A new dance theatre work about a kite maker who tries to reach the moon. 90 minutes with no interval. Performed in Malay with English surtitles.',
     'moon', (v_today + interval '60 days 20 hours') at time zone 'Asia/Kuala_Lumpur', now());

  insert into public.ticket_types (event_id, name, price_sen, capacity) values
    (c_lorong, 'Floor standing', 12800, 100),
    (c_lorong, 'Balcony seat', 18800, 20),
    (c_rimba, 'Day pass', 15000, 1500),
    (c_rimba, 'Canopy deck', 32000, 200),
    (c_wau, 'Stalls', 9500, 240),
    (c_wau, 'Circle', 6500, 160),
    (c_wau, 'Student', 3500, 50);

  -- Past sales: 96 of 100 floor and all 20 balcony at Lorong Lights, 200 at Rimbalaya.
  for v_sale in
    select tt.id as type_id, row_number() over () as n
    from public.ticket_types tt
    join (values ('Floor standing', 96), ('Balcony seat', 20), ('Day pass', 172), ('Canopy deck', 28)) s(name, qty)
      on s.name = tt.name
    cross join lateral generate_series(1, s.qty)
  loop
    perform private.issue_ticket(
      v_sale.type_id, v_fans[1 + v_sale.n % array_length(v_fans, 1)],
      (array['fpx', 'card', 'ewallet']::public.payment_method[])[1 + v_sale.n % 3],
      now() - random() * interval '25 days' - interval '2 hours'
    );
  end loop;

  -- Three festival tickets listed for resale at or below face value.
  with picked as (
    (select t.*, 15000 as price_sen from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id
      where tt.name = 'Day pass' order by t.id limit 1)
    union all
    (select t.*, 12000 from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id
      where tt.name = 'Day pass' order by t.id offset 1 limit 1)
    union all
    (select t.*, 28000 from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id
      where tt.name = 'Canopy deck' order by t.id limit 1)
  ), listed as (
    insert into public.listings (ticket_id, ticket_type_id, face_value_sen, seller_id, price_sen)
    select id, ticket_type_id, face_value_sen, owner_id, price_sen from picked
    returning ticket_id
  )
  update public.tickets set status = 'listed' where id in (select ticket_id from listed);
end $$;

revoke execute on function public.reset_demo() from public, anon, authenticated;
grant execute on function public.reset_demo() to service_role;
