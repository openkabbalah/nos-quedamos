-- Reutiliza el bloqueo y los intentos de claim_mail sin copiar el correo al historial.
create function public.claim_mail_for_delivery()
returns table (
  id uuid, sender text, event text, recipient text, body text,
  attempts integer, created_at timestamptz, reply_to text
)
language sql security definer set search_path='' as $$
  select mail.id, mail.sender, mail.event, mail.recipient, mail.body,
    mail.attempts, mail.created_at, (
      select trim(u.email)
      from public.members m join auth.users u on u.id=m.user_id
      where m.property_id=mail.property_id and m.role='owner'
        and nullif(trim(u.email),'') is not null
      order by m.created_at,m.id limit 1
    )
  from public.claim_mail() mail
$$;
revoke execute on function public.claim_mail_for_delivery() from public,anon,authenticated;
grant execute on function public.claim_mail_for_delivery() to service_role;
