-- Solo se publica una señal de invalidación. Los datos del huésped se consultan con su sesión.
create table public.panel_changes (
  property_id uuid primary key references public.properties(id) on delete cascade,
  revision uuid not null default gen_random_uuid()
);
alter table public.panel_changes enable row level security;
revoke all on public.panel_changes from public,anon,authenticated;
grant select on public.panel_changes to authenticated;
create policy team on public.panel_changes for select to authenticated
  using (private.staff(property_id) is not null or private.is_admin());

create function private.signal_panel() returns trigger language plpgsql security definer
set search_path='' as $$
begin
  insert into public.panel_changes(property_id) values(coalesce(new.property_id,old.property_id))
  on conflict(property_id) do update set revision=excluded.revision;
  return null;
end;
$$;
do $$
declare t text;
begin
  foreach t in array array['properties','units','unit_types','rates','rate_plans','seasons','holidays',
      'guests','bookings','booking_units','booking_extras','payments','holds','blocks','checkins',
      'message_log','message_templates','members'] loop
    execute format('create trigger signal_panel after insert or update or delete on public.%I
       for each row execute function private.signal_panel()',t);
  end loop;
  if exists(select from pg_publication where pubname='supabase_realtime') then
    alter publication supabase_realtime add table public.panel_changes;
  end if;
end;
$$;

alter table public.bookings add column version uuid not null default gen_random_uuid();
create function private.bump_version() returns trigger language plpgsql set search_path='' as $$
begin
  new.version:=gen_random_uuid();
  return new;
end;
$$;
create trigger bump_version before update on public.bookings
  for each row execute function private.bump_version();

create index on public.audit_log(property_id,entity_id,created_at);
create index on public.bookings(property_id,check_in,check_out);
create index on public.payments(property_id,booking_id);
create trigger audit_block after insert or update or delete on public.blocks
  for each row execute function private.audit_booking();
create trigger audit_rate after insert or update or delete on public.rates
  for each row execute function private.audit_booking();

create function private.require_calendar(p uuid) returns void
language plpgsql stable set search_path='' as $$
begin
  if not private.is_admin() and coalesce(private.staff(p) in ('owner','reception'),false)=false
    then raise insufficient_privilege; end if;
end;
$$;

create function public.panel_properties() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'slug',p.slug,
    'role',case when private.is_admin() then 'owner' else private.staff(p.id)::text end)
    order by p.name,p.id),'[]')
  from public.properties p where private.is_admin() or private.staff(p.id) is not null
$$;

create function private.panel_plan(p uuid) returns uuid language sql stable set search_path='' as $$
  select r.id from public.rate_plans r join public.properties a on a.id=r.property_id
  where a.id=p and (a.active_plan_id is null or r.id=a.active_plan_id)
  order by r.created_at,r.id limit 1
$$;

-- Se muestran también los precios de unidades ocupadas, con la jerarquía de quote.
create function private.panel_days(p uuid, d1 date, d2 date)
returns table(type_id uuid, day date, price bigint, minimum integer, closed boolean,
  no_arrival boolean,no_departure boolean)
language sql stable set search_path='' as $$
  select t.id,cal.d,coalesce(r.price,s.price,
      case when extract(isodow from cal.d) in(5,6) then t.weekend_price end,t.base_price),
    greatest(r.min_nights,s.min_nights,1),coalesce(r.closed,false),
    coalesce(r.closed_arrival,false) or
      (s.arrival_days is not null and not extract(isodow from cal.d)=any(s.arrival_days)),
    coalesce(r.closed_departure,false)
  from public.unit_types t cross join (select d1+generate_series(0,d2-d1) d) cal
  left join public.rates r on r.property_id=p and r.unit_type_id=t.id and r.day=cal.d
    and r.rate_plan_id=(select private.panel_plan(p))
  left join lateral (
    select * from public.seasons ss where ss.property_id=p and ss.unit_type_id=t.id
      and cal.d between ss.starts_on and ss.ends_on
    order by ss.starts_on desc,ss.created_at desc,ss.id limit 1
  ) s on true where t.property_id=p
$$;

create function public.panel_window(p uuid,d1 date,d2 date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.require_calendar(p);
  if d2<=d1 or d2-d1>124 then raise invalid_parameter_value; end if;
  return jsonb_build_object(
    'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'capacity',t.capacity)
      order by t.name) from public.unit_types t where t.property_id=p),'[]'),
    'units',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,
      'type',u.unit_type_id,'cleaning',u.cleaning_status) order by u.sort_order,u.name)
      from public.units u where u.property_id=p),'[]'),
    'rates',coalesce((select jsonb_object_agg(type_id::text||day::text,jsonb_build_object(
      'price',price::text,'min',minimum,'closed',closed,'noArrival',no_arrival,'noDeparture',no_departure))
      from private.panel_days(p,d1,d2-1)),'{}'),
    'holidays',coalesce((select jsonb_object_agg(day,name) from public.holidays
      where property_id=p and day>=d1 and day<d2),'{}'),
    'blocks',coalesce((select jsonb_agg(jsonb_build_object('id',o.source_id,'unit',o.unit_id,
      'start',o.check_in,'end',o.check_out,'reason',coalesce(b.reason,'En pago'),'kind',o.source))
      from private.occupancy o left join public.blocks b on b.id=o.source_id and b.property_id=p
      where o.property_id=p and o.source in ('blocks','holds') and o.check_in<d2 and o.check_out>d1
      and (o.expires_at is null or o.expires_at>statement_timestamp())),'[]'),
    'bookings',coalesce((select jsonb_agg(jsonb_build_object(
      'id',b.id,'version',b.version,'unit',bu.unit_id,'start',b.check_in,'end',b.check_out,
      'status',b.status,'channel',b.channel,'name',coalesce(g.name,b.code),'code',b.code,
      'depositPaid',a.paid>=b.deposit,'due',b.total>a.paid,'checked',b.status in ('in_house','completed'),
      'total',b.total::text) order by b.check_in,b.code)
      from public.bookings b join public.booking_units bu on bu.booking_id=b.id
      left join public.guests g on g.id=b.guest_id
      cross join lateral (select coalesce(sum(amount),0) paid from public.payments
        where property_id=p and booking_id=b.id and status in ('paid','approved')) a
      where b.property_id=p and b.check_in<d2 and b.check_out>d1
        and b.status not in ('in_payment','expired')),'[]'));
end;
$$;

create function public.panel_detail(p uuid,booking uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.require_calendar(p);
  return (select jsonb_build_object(
    'id',b.id,'version',b.version,'code',b.code,'name',coalesce(g.name,'Sin huésped'),
    'email',g.email,'whatsapp',g.whatsapp,'dni',g.dni,'guestNotes',g.notes,'stays',g.stay_count,
    'status',b.status,'channel',b.channel,'origin',b.origin,'start',b.check_in,'end',b.check_out,
    'arrival',a.check_in,'departure',a.check_out,'created',b.created_at,'notes',b.notes,
    'adults',b.adults,'children',b.children,'babies',b.babies,'pets',b.pets,
    'total',b.total::text,'deposit',b.deposit::text,'discount',b.discount::text,'balance',b.balance::text,
    'paid',coalesce((select sum(amount) from public.payments where property_id=p
      and booking_id=b.id and status in ('paid','approved')),0)::text,
    'units',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,
      'prices',bu.nightly_prices::text[]) order by u.name) from public.booking_units bu
      join public.units u on u.id=bu.unit_id where bu.booking_id=b.id),'[]'),
    'extras',coalesce((select jsonb_agg(jsonb_build_object('name',e.name,'quantity',be.quantity,
      'price',be.price::text,'at',s.starts_at)) from public.booking_extras be join public.extras e
      on e.id=be.extra_id left join public.extra_slots s on s.id=be.slot_id where be.booking_id=b.id),'[]'),
    'payments',coalesce((select jsonb_agg(jsonb_build_object('id',id,'method',method,'amount',amount::text,
      'status',status,'date',created_at) order by created_at) from public.payments where booking_id=b.id),'[]'),
    'checkin',(select jsonb_build_object('arrival',arrival_at,'accepted',accepted_rules,'plate',license_plate)
      from public.checkins where booking_id=b.id order by created_at desc limit 1),
    'messages',coalesce((select jsonb_agg(jsonb_build_object('channel',channel,'event',event,
      'status',status,'body',body,'at',coalesce(sent_at,created_at)) order by created_at desc)
      from public.message_log where booking_id=b.id),'[]'),
    'templates',coalesce((select jsonb_agg(jsonb_build_object('event',event,'body',body) order by event)
      from public.message_templates where property_id=p and channel='whatsapp'),'[]'),
    'history',coalesce((select jsonb_agg(jsonb_build_object('action',l.action,'at',l.created_at,
      'actor',l.actor_id,'entity',l.entity,'before',l.before_data->>'status','after',l.after_data->>'status',
      'description',l.after_data->>'description') order by l.created_at desc)
      from public.audit_log l where l.property_id=p and (l.entity_id=b.id
        or l.after_data->>'booking_id'=b.id::text or l.before_data->>'booking_id'=b.id::text)),'[]')
    ) from public.bookings b join public.properties a on a.id=b.property_id
      left join public.guests g on g.id=b.guest_id where b.property_id=p and b.id=booking);
end;
$$;
revoke execute on function private.panel_days(uuid,date,date),private.panel_plan(uuid),
  private.require_calendar(uuid),private.signal_panel(),private.bump_version(),
  public.panel_properties(),public.panel_window(uuid,date,date),public.panel_detail(uuid,uuid)
  from public,anon,authenticated;
grant execute on function public.panel_properties(),public.panel_window(uuid,date,date),
  public.panel_detail(uuid,uuid) to authenticated;
