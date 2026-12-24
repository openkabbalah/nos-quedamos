-- Un convenio con cupos propios (p. ej. Nono) no consume lugares de fundador:
-- sus altas reciben el descuento del convenio. Los Reartes queda como estaba.
alter table public.referral_codes add column own_slots boolean not null default true;
update public.referral_codes set own_slots=false where code='LOSREARTES';

create function private.convenio_sin_cupo() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select from public.referral_codes c
    where c.id=new.code_id and c.type='institutional' and c.own_slots) then
    update public.organizations o
       set founder_number=null, founder_until=null,
           monthly=private.plan_price(false,o.channel_addon)
     where o.property_id=new.referred_property_id and o.founder_number is not null
       and o.subscription_id is null;
  end if;
  return new;
end $$;
revoke execute on function private.convenio_sin_cupo() from public,anon,authenticated;
create trigger convenio_sin_cupo after insert on public.referrals
  for each row execute function private.convenio_sin_cupo();
