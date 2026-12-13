-- El historial no depende de la ventana virtual del calendario.
create function public.panel_report(p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  today date:=(now() at time zone 'America/Argentina/Cordoba')::date;
begin
  perform private.require_calendar(p);
  return jsonb_build_object(
    'holds',(select count(*) from public.holds where property_id=p and expires_at between now() and now()+interval '5 minutes'),
    'holidays',coalesce((select jsonb_agg(distinct h.name) from public.holidays h
      where h.property_id=p and h.long_weekend and h.day between today and today+60
      and exists(select from public.unit_types t where t.property_id=p and not exists(
        select from public.rates r where r.property_id=p and r.unit_type_id=t.id and r.day=h.day and r.rate_plan_id=private.panel_plan(p))
        and not exists(select from public.seasons s where s.property_id=p and s.unit_type_id=t.id and h.day between s.starts_on and s.ends_on))),'[]'),
    'blocks',coalesce((select jsonb_agg(jsonb_build_object('unit',unit_id,'start',check_in,'end',check_out)) from public.blocks where property_id=p),'[]'),
    'rows',coalesce((select jsonb_agg(jsonb_build_object(
      'id',b.id,'code',b.code,'start',b.check_in,'end',b.check_out,'status',b.status,
      'channel',b.channel,'created',b.created_at,'total',b.total::text,'discount',b.discount::text,
      'coupon',c.code,'pets',b.pets,'people',b.adults+b.children+b.babies,
      'guest',g.id,'name',g.name,'email',g.email,'phone',g.whatsapp,'notes',g.notes,'preferences',g.preferences,
      'checkin',exists(select from public.checkins where booking_id=b.id and accepted_rules),
      'verify',exists(select from public.payments where booking_id=b.id and status='pending' and method='transfer'),
      'paid',coalesce((select sum(amount) from public.payments where booking_id=b.id and status in ('paid','approved')),0)::text,
      'messages',coalesce((select jsonb_agg(m order by m.sent_at desc) from
        (select channel,body,created_at sent_at from public.message_log where booking_id=b.id order by created_at desc limit 5) m),'[]'),
      'units',coalesce((select jsonb_agg(jsonb_build_object('id',u.unit_id,'prices',u.nightly_prices::text[]) order by u.unit_id)
        from public.booking_units u where u.booking_id=b.id),'[]')
    ) order by b.created_at desc) from public.bookings b join public.guests g on g.id=b.guest_id
      left join public.coupons c on c.id=b.coupon_id where b.property_id=p and b.status not in ('expired','in_payment')),'[]')
  );
end;
$$;
revoke execute on function public.panel_report(uuid) from public,anon;
grant execute on function public.panel_report(uuid) to authenticated;
create index on public.payments(booking_id);
create index on public.message_log(booking_id,created_at desc);
create index on public.checkins(booking_id);
create index on public.booking_units(booking_id);
