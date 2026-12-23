-- El 30 % de fundador no se suma al descuento de un convenio o referido: vale el mejor de los dos.
create or replace function private.fee(p uuid,m text)
returns table(gross bigint,discount bigint,cap bigint,credit bigint,net bigint)
language sql stable set search_path='' as $$
 with base as (
   select o.monthly amount,coalesce(r.discount_pct,0) pct,
    case when o.founder_number is not null and o.founder_until>now()
      then private.plan_price(false,o.channel_addon) end list,
    cfg.property_credit_cap_pct lim,o.id org
   from public.organizations o cross join private.referral_config cfg
   left join public.referrals r on r.referred_property_id=o.property_id
   where o.property_id=p
 ), amounts as (
   select *,case when list is null then round(amount*pct/100)::bigint
     else greatest(0,amount-round(list*(100-pct)/100)::bigint) end reduction from base
 ), credits as (
   select *,round((amount-reduction)*lim/100)::bigint maximum,
    coalesce((select sum(l.commission_cents) from public.referral_ledger l
      join public.referral_codes c on c.id=l.code_id join public.properties a on a.id=c.property_id
      where a.organization_id=org and l.period=private.previous_month(m)
      and l.kind='credit' and l.status in ('pending','applied')),0)::bigint earned from amounts
 )
 select amount,reduction,maximum,least(maximum,earned),amount-reduction-least(maximum,earned) from credits
$$;
