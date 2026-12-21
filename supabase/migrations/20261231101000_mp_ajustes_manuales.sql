-- Un aviso por pago y estado, incluso ante entregas concurrentes del webhook.
create table private.mp_adjustments (
  property_id uuid not null,
  payment_id uuid not null,
  state text not null check (state in ('partially_refunded','refunded','charged_back')),
  created_at timestamptz not null default now(),
  primary key (payment_id,state),
  foreign key (property_id,payment_id) references public.payments(property_id,id)
);
alter table private.mp_adjustments enable row level security;
revoke all on private.mp_adjustments from public,anon,authenticated;

create function public.mp_adjustment(p_property uuid,p_collector text,p_reference uuid,
  p_payment text,p_amount bigint,p_state text)
returns void language plpgsql security definer set search_path='' as $$
declare
  pago uuid;
  reserva text;
  motivo text;
begin
  -- Verificar el vínculo con la cuenta y la reserva originales. Excluye
  -- regalos, cobros no acreditados y el circuito de refund_pending.
  select p.id,b.code into pago,reserva
    from public.payments p
    join public.bookings b on b.property_id=p.property_id and b.id=p.booking_id
    join private.checkouts c on c.property_id=b.property_id and c.booking_id=b.id
    where p.property_id=p_property and p.mp_payment_id=p_payment
      and p.method='mercadopago' and p.status='approved' and p.amount=p_amount
      and c.mp_reference=p_reference and c.mp_collector=p_collector;
  if not found then return; end if;

  insert into private.mp_adjustments(property_id,payment_id,state)
    values(p_property,pago,p_state) on conflict(payment_id,state) do nothing;
  if not found then return; end if;

  motivo:=case p_state when 'charged_back' then 'un contracargo'
    when 'partially_refunded' then 'una devolución parcial' else 'una devolución' end;
  perform private.send(p_property,u.email,'Revisar pago de Mercado Pago',
    format('Mercado Pago informó %s del pago %s de la reserva %s. Revisalo en Mercado Pago y ajustá la reserva a mano.',
      motivo,p_payment,reserva),
    'mp-adjustment/'||pago::text||'/'||p_state||'/')
  from public.members m join auth.users u on u.id=m.user_id
  where m.property_id=p_property and m.role='owner' and nullif(trim(u.email),'') is not null;
end $$;
revoke all on function public.mp_adjustment(uuid,text,uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.mp_adjustment(uuid,text,uuid,text,bigint,text) to service_role;
