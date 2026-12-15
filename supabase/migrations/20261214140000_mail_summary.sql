-- Congelar los datos visibles junto con el texto para que coincidan en los reintentos.
alter table public.message_log add column mail_summary jsonb;

create function private.snapshot_mail() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  select jsonb_build_object('ubicacion',p.location) ||
    case when new.event in ('Confirmación','Reserva recibida') and b.id is not null
      then jsonb_build_object(
        'ingreso',to_char(b.check_in,'DD/MM/YYYY'),'salida',to_char(b.check_out,'DD/MM/YYYY'),
        'desde',to_char(p.check_in,'HH24:MI'),'hasta',to_char(p.check_out,'HH24:MI'),
        'total',private.pesos(b.total),'saldo',private.pesos(b.balance),'codigo',b.code)
      else '{}'::jsonb end
  into new.mail_summary
  from public.properties p left join public.bookings b
    on b.property_id=p.id and b.id=new.booking_id
  where p.id=new.property_id;
  return new;
end $$;
revoke execute on function private.snapshot_mail() from public,anon,authenticated;
create trigger snapshot_mail before insert on public.message_log
for each row when (new.channel='email') execute function private.snapshot_mail();

drop function public.claim_mail_for_delivery();
-- Reutiliza el bloqueo y los intentos de claim_mail sin copiar el correo al historial.
create function public.claim_mail_for_delivery()
returns table (
  id uuid, sender text, event text, recipient text, body text,
  attempts integer, created_at timestamptz, reply_to text, mail_summary jsonb
)
language sql security definer set search_path='' as $$
  select mail.id, mail.sender, mail.event, mail.recipient, mail.body,
    mail.attempts, mail.created_at, (
      select trim(u.email)
      from public.members m join auth.users u on u.id=m.user_id
      where m.property_id=mail.property_id and m.role='owner'
        and nullif(trim(u.email),'') is not null
      order by m.created_at,m.id limit 1
    ), mail.mail_summary
  from public.claim_mail() mail
$$;
revoke execute on function public.claim_mail_for_delivery() from public,anon,authenticated;
grant execute on function public.claim_mail_for_delivery() to service_role;
