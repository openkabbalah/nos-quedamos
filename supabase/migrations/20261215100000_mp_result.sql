-- El webhook autenticado registra el intento fallido sin liberar el hold.
alter table private.checkouts add column mp_rejected_at timestamptz;
create function public.mp_rejected(p_property uuid,p_collector text,p_reference uuid,p_created timestamptz)
returns void language sql security definer set search_path='' as $$
  update private.checkouts set mp_rejected_at=p_created
  where mp_reference=p_reference and property_id=p_property and mp_collector=p_collector
    and p_created>=accepted_at and method is null
$$;
revoke execute on function public.mp_rejected(uuid,text,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.mp_rejected(uuid,text,uuid,timestamptz) to service_role;

-- Referencia aleatoria e indexada de la preferencia, nunca el token de pago o el ID de reserva.
create function public.mp_result(external_reference uuid,p_slug text) returns jsonb
language sql stable security definer set search_path='' set statement_timeout='2s' as $$
  select jsonb_build_object(
    'code',b.code,'name',p.name,'start',b.check_in,'end',b.check_out,
    'unit',(select string_agg(u.name,', ' order by u.name) from public.booking_units bu
      join public.units u on u.id=bu.unit_id and u.property_id=bu.property_id
      where bu.booking_id=b.id and bu.property_id=p.id),
    'paid',coalesce(pay.paid,0)::text,'balance',b.balance::text,
    'status',case
      when b.status='cancelled' then 'cancelled'
      when b.status in ('confirmed','in_house','completed') and pay.paid>0 then 'confirmed'
      when pay.refund then 'refund'
      when b.status='expired' or c.expires_at<=now() then 'cancelled'
      when c.mp_rejected_at>=c.accepted_at then 'rejected'
      else 'pending' end)
  from private.checkouts c
  join public.properties p on p.id=c.property_id
  join public.bookings b on b.id=c.booking_id and b.property_id=p.id
  cross join lateral (
    select sum(amount) filter(where status='approved') paid,
      bool_or(status='refund_pending') refund
    from public.payments where booking_id=b.id and property_id=p.id and method='mercadopago'
  ) pay
  where c.mp_reference=external_reference and p.slug=p_slug and p.status='active'
    and c.method is null and c.expires_at>now()-interval '48 hours'
$$;
revoke execute on function public.mp_result(uuid,text) from public;
grant execute on function public.mp_result(uuid,text) to anon,authenticated,service_role;
