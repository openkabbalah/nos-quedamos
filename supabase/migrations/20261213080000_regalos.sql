alter table public.vouchers add column reference uuid unique default gen_random_uuid(),add column collector text,
 add column payment text unique,add column pdf uuid unique default gen_random_uuid();
revoke insert,update,delete on public.vouchers from authenticated;
alter table public.payments add column voucher_id uuid,add foreign key(property_id,voucher_id) references public.vouchers(property_id,id);
create policy voucher_guard on public.payments as restrictive for all to authenticated using(voucher_id is null or private.staff(property_id)='owner' or private.is_admin()) with check(voucher_id is null);
create policy voucher_delete on public.payments as restrictive for delete to authenticated using(voucher_id is null);

create function public.gift_order(p uuid,buyer_email text,for_name text,pesos int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v public.vouchers;
begin
 if pesos not between 1000 and 10000000 then raise invalid_parameter_value; end if;
 insert into public.vouchers(property_id,code,amount,balance,buyer,recipient,collector)
 select p,upper(replace(gen_random_uuid()::text,'-','')),pesos::bigint*100,0,buyer_email,for_name,collector from public.mp_accounts where property_id=p returning * into strict v;
 return jsonb_build_object('property',p,'reference',v.reference,'deposit',v.amount::text,'code','Regalo',
 'expires',now()+interval '1 hour','slug',(select slug from public.properties where id=p));
end $$;

alter function public.mp_credit(uuid,text,uuid,text,bigint) rename to booking_credit;
create function public.mp_credit(p_property uuid,p_collector text,p_reference uuid,p_payment text,p_amount bigint)
returns text language plpgsql security definer set search_path='' as $$
declare v public.vouchers;
begin
 select * into v from public.vouchers where property_id=p_property and reference=p_reference and collector=p_collector for update;
 if not found then return public.booking_credit(p_property,p_collector,p_reference,p_payment,p_amount); end if;
 if v.payment=p_payment then return 'duplicate'; end if;
 if v.amount<>p_amount or v.payment is not null then
 perform private.send(v.property_id,u.email,'Devolución pendiente','Revisá el cobro de regalo '||p_payment,p_payment)
 from public.members m join auth.users u on u.id=m.user_id where m.property_id=v.property_id and m.role='owner' and u.email is not null;
 return 'refund_pending';
 end if;
 update public.vouchers set payment=p_payment,balance=amount where id=v.id;
 perform private.send(v.property_id,v.buyer,'Tu regalo','Descargá el voucher en {app}/regalo/'||v.pdf,v.id::text);
 return 'activated';
end $$;

create function public.redeem(t uuid,gift text) returns bigint language plpgsql security definer set search_path='' as $$
declare c private.checkouts; b public.bookings; v public.vouchers;
begin
 select * into strict c from private.checkouts where token=t for update;
 select * into strict b from public.bookings where id=c.booking_id for update;
 select * into strict v from public.vouchers where property_id=b.property_id and code=upper(trim(gift)) and payment is not null for update;
 if exists(select from public.payments where voucher_id=v.id and booking_id=b.id) then return v.balance; end if;
 if public.receipt_folder(t) is null or v.balance<b.deposit then raise invalid_parameter_value; end if;
 delete from public.holds where booking_id=b.id;
 update public.vouchers set balance=balance-b.deposit where id=v.id returning balance into v.balance;
 insert into public.payments(property_id,booking_id,method,status,amount,voucher_id) values(b.property_id,b.id,'voucher','paid',b.deposit,v.id);
 update public.bookings set status='confirmed',origin='voucher',balance=total-deposit where id=b.id;
 return v.balance;
end $$;
revoke execute on function public.gift_order(uuid,text,text,int),public.mp_credit(uuid,text,uuid,text,bigint),public.redeem(uuid,text) from public,anon,authenticated;
grant execute on function public.gift_order(uuid,text,text,int),public.mp_credit(uuid,text,uuid,text,bigint),public.redeem(uuid,text) to service_role;

-- Al vencer la invitación avanzamos una posición si todavía hay oferta para esas fechas.
alter table public.waitlist add column processed boolean not null default false;
create index wait_turn on public.waitlist(notified_at) where not processed;
create function private.next_waiting() returns void language plpgsql security definer set search_path='' as $$
declare previous public.waitlist; candidate public.waitlist;
begin
 for previous in select * from public.waitlist where not processed and notified_at<=now()-interval '2 hours'
 order by notified_at limit 100 for update skip locked loop
   update public.waitlist set processed=true where id=previous.id;
   if previous.check_in < (now() at time zone 'America/Argentina/Cordoba')::date then continue; end if;
   select * into candidate from public.waitlist w where w.property_id=previous.property_id
     and w.check_in=previous.check_in and w.check_out=previous.check_out and w.notified_at is null
     order by created_at,id limit 1 for update skip locked;
   if found and jsonb_array_length(public.booking_options(jsonb_build_object(
     'propertyId',candidate.property_id,'checkIn',candidate.check_in,'checkOut',candidate.check_out,
     'adults',candidate.guests,'children',0,'babies',0,'pets',0,'extras','[]'::jsonb)))>0 then
     update public.waitlist set notified_at=now() where id=candidate.id;
     perform private.send(candidate.property_id,candidate.contact,'Se liberó lugar',
       'Consultá disponibilidad durante 2 horas en {app}/espera/'||candidate.invitation,candidate.id::text);
   end if;
 end loop;
end $$;
revoke execute on function private.next_waiting() from public,anon,authenticated;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('waitlist-next','*/5 * * * *','select private.next_waiting()');
 end if;
end $$;
