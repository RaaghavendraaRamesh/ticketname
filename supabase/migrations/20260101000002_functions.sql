-- Every change to a ticket happens here.
-- Any function that changes an existing ticket locks its row first, so competing
-- purchases, cancellations and check-ins on one ticket run one at a time.
-- Errors raised with the default code (P0001) are written to be shown to the user.

create function private.require_fan() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.my_role() is distinct from 'fan' then
    raise exception 'Switch to a fan account to do this.';
  end if;
  return auth.uid();
end $$;

create function private.require_on_sale(p_event_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select starts_at from public.events where id = p_event_id) <= now() then
    raise exception 'Sales have closed for this event.';
  end if;
end $$;

-- 5% service fee, rounded to the nearest sen.
create function private.create_order(
  p_buyer_id uuid, p_listing_id uuid, p_subtotal_sen integer, p_method public.payment_method, p_at timestamptz default now()
) returns uuid
language sql security definer set search_path = '' as $$
  insert into public.orders (buyer_id, listing_id, subtotal_sen, fee_sen, payment_method, created_at)
  values (p_buyer_id, p_listing_id, p_subtotal_sen, (p_subtotal_sen * 5 + 50) / 100, p_method, p_at)
  returning id
$$;

-- Takes one ticket from capacity and issues it. Returns null when sold out.
create function private.issue_ticket(
  p_type_id uuid, p_buyer_id uuid, p_method public.payment_method, p_at timestamptz default now()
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

  insert into public.tickets (event_id, ticket_type_id, owner_id, face_value_sen, created_at)
  values (v_type.event_id, v_type.id, p_buyer_id, v_type.price_sen, p_at)
  returning id into v_ticket_id;

  v_order_id := private.create_order(p_buyer_id, null, v_type.price_sen, p_method, p_at);

  insert into public.ticket_codes (ticket_id, ticket_type_id, holder_id, order_id, created_at)
  values (v_ticket_id, v_type.id, p_buyer_id, v_order_id, p_at);

  return v_order_id;
end $$;

-- p_price_sen is the price the buyer saw, so an edit during checkout never changes what they pay.
create function public.buy_ticket(p_ticket_type_id uuid, p_price_sen integer, p_payment_method public.payment_method)
returns uuid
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

  v_order_id := private.issue_ticket(p_ticket_type_id, v_buyer_id, p_payment_method);
  if v_order_id is null then
    raise exception 'Sold out. Someone bought the last ticket.';
  end if;
  return v_order_id;
end $$;

create function public.list_ticket(p_ticket_id uuid, p_price_sen integer) returns uuid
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
  insert into public.listings (ticket_id, ticket_type_id, face_value_sen, seller_id, price_sen)
  values (v_ticket.id, v_ticket.ticket_type_id, v_ticket.face_value_sen, v_seller_id, p_price_sen)
  returning id into v_listing_id;

  update public.tickets set status = 'listed' where id = v_ticket.id;
  return v_listing_id;
end $$;

create function public.cancel_listing(p_ticket_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_seller_id uuid := private.require_fan();
begin
  perform 1 from public.tickets where id = p_ticket_id and owner_id = v_seller_id and status = 'listed' for update;
  if not found then
    raise exception 'This listing is no longer open. The ticket may have just been sold.';
  end if;

  update public.listings set status = 'cancelled' where ticket_id = p_ticket_id and status = 'open';
  update public.tickets set status = 'active' where id = p_ticket_id;
end $$;

create function public.buy_listing(p_listing_id uuid, p_payment_method public.payment_method) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer_id uuid := private.require_fan();
  v_listing public.listings;
  v_ticket public.tickets;
  v_order_id uuid;
begin
  select * into v_ticket from public.tickets
  where id = (select ticket_id from public.listings where id = p_listing_id)
  for update;

  -- Read after taking the lock: a competing buyer may have just finished.
  select * into v_listing from public.listings where id = p_listing_id and status = 'open';
  if not found then
    raise exception 'This resale ticket is no longer available. You have not been charged.';
  end if;
  if v_listing.seller_id = v_buyer_id then
    raise exception 'This is your own listing.';
  end if;
  perform private.require_on_sale(v_ticket.event_id);

  update public.listings set status = 'sold' where id = v_listing.id;
  update public.ticket_codes set cancelled_at = now() where ticket_id = v_ticket.id and cancelled_at is null;
  update public.tickets set owner_id = v_buyer_id, status = 'active' where id = v_ticket.id;

  v_order_id := private.create_order(v_buyer_id, v_listing.id, v_listing.price_sen, p_payment_method);
  insert into public.ticket_codes (ticket_id, ticket_type_id, holder_id, order_id)
  values (v_ticket.id, v_ticket.ticket_type_id, v_buyer_id, v_order_id);

  return v_order_id;
end $$;

-- Returns { result, used_at?, name?, ticket_type? }. Only 'valid' lets someone in.
create function public.check_in(p_event_id uuid, p_code text) returns jsonb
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
  return jsonb_build_object(
    'result', 'valid',
    'name', (select name from public.profiles where id = v_ticket.owner_id),
    'ticket_type', (select name from public.ticket_types where id = v_ticket.ticket_type_id)
  );
end $$;

-- Creates (p_event_id null) or edits an event and its ticket types together.
-- Runs as the caller, so row level security decides what they may change.
create function public.save_event(p_event_id uuid, p_event jsonb, p_types jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_event_id uuid := p_event_id;
  v_type record;
begin
  if v_event_id is null then
    insert into public.events (organiser_id, title, artist, venue, description, poster, starts_at)
    values (auth.uid(), p_event->>'title', p_event->>'artist', p_event->>'venue',
            p_event->>'description', p_event->>'poster', (p_event->>'starts_at')::timestamptz)
    returning id into v_event_id;
  else
    update public.events set
      title = p_event->>'title', artist = p_event->>'artist', venue = p_event->>'venue',
      description = p_event->>'description', poster = p_event->>'poster',
      starts_at = (p_event->>'starts_at')::timestamptz
    where id = v_event_id;
    if not found then
      raise exception 'You can only edit your own events.';
    end if;
  end if;

  for v_type in select * from jsonb_to_recordset(p_types) as x(id uuid, name text, price_sen integer, capacity integer)
  loop
    if v_type.id is null then
      insert into public.ticket_types (event_id, name, price_sen, capacity)
      values (v_event_id, v_type.name, v_type.price_sen, v_type.capacity);
    else
      update public.ticket_types
      set name = v_type.name, price_sen = v_type.price_sen, capacity = v_type.capacity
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

-- The private functions above are called only by other functions, never by users.
revoke execute on function
  private.require_fan(), private.require_on_sale(uuid),
  private.create_order(uuid, uuid, integer, public.payment_method, timestamptz),
  private.issue_ticket(uuid, uuid, public.payment_method, timestamptz)
from public, anon, authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.buy_ticket(uuid, integer, public.payment_method),
  public.list_ticket(uuid, integer),
  public.cancel_listing(uuid),
  public.buy_listing(uuid, public.payment_method),
  public.check_in(uuid, text),
  public.save_event(uuid, jsonb, jsonb)
to authenticated;
