-- Cupo interno de fundadores: 30. La web pública sigue comunicando los primeros 10.
alter table public.organizations drop constraint organizations_founder_number_check;
alter table public.organizations add constraint organizations_founder_number_check
  check (founder_number between 1 and 30);

create or replace function private.start_trial(p uuid, email text, addon boolean) returns void
language plpgsql set search_path='' as $$
declare slot int;
begin
 perform pg_advisory_xact_lock(1291341);
 select coalesce(max(founder_number),0)+1 into slot from public.organizations where founder_number is not null;
 update public.organizations set billing_email=email,subscription_status='trial',expires_at=now()+interval '15 days',
 founder_number=case when slot<=30 then slot end,
 founder_until=case when slot<=30 then now()+interval '15 days'+interval '12 months' end,
 monthly=private.plan_price(slot<=30,addon),channel_addon=addon
 where property_id=p;
end $$;
