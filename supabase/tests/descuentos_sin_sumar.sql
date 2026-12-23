begin;
do $$
declare p uuid:='10000000-0000-4000-8000-000000000001'; c uuid; f record;
begin
 select id into strict c from public.referral_codes where code=private.ref_code('losreartes');
 delete from public.referrals where referred_property_id=p;
 insert into public.referrals(code_id,referred_property_id,source,discount_pct,trial_days) values(c,p,'manual',20,30);
 update public.organizations set property_id=p where id=(select organization_id from public.properties where id=p) and property_id is null;
 update public.organizations set founder_number=coalesce(founder_number,1),channel_addon=false,monthly=private.plan_price(true,false) where property_id=p;
 select * into strict f from private.fee(p,'2026-12');
 if f.net<>3430000 or f.discount<>0 then raise exception 'Fundador suma descuentos %',f; end if;
 update public.referrals set discount_pct=50 where referred_property_id=p;
 select * into strict f from private.fee(p,'2026-12');
 if f.net<>2450000 then raise exception 'No toma el mejor %',f; end if;
 update public.organizations set founder_number=null,founder_until=null,monthly=4900000 where property_id=p;
 update public.referrals set discount_pct=20 where referred_property_id=p;
 select * into strict f from private.fee(p,'2026-12');
 if f.net<>3920000 then raise exception 'Sin fundador %',f; end if;
end $$;
rollback;
