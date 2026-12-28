-- Referidos en el directorio gratuito. El aviso guarda el código de quien lo
-- recomendó y ese vínculo se respeta cuando el alojamiento contrata.
alter table public.free_listings
  add column referral_code text references public.referral_codes(code) on update cascade,
  add column created_at timestamptz not null default now();

-- Se compara por los últimos 10 dígitos: con o sin 54 9.
create function private.tel10(v text) returns text language sql immutable set search_path='' as $$
 select case when length(regexp_replace(coalesce(v,''),'[^0-9]','','g'))>=10
   then right(regexp_replace(v,'[^0-9]','','g'),10) end
$$;

-- Un código sirve para este contacto si está vigente y no es de la propia persona.
create function private.usable_code(candidate text, mail text, tel text) returns text
language sql stable set search_path='' as $$
 select c.code from public.referral_codes c left join public.ambassadors a on a.id=c.ambassador_id
 where c.code=private.ref_code(candidate) and private.valid_code(c)
   and (a.id is null or (a.email is distinct from lower(trim(mail))
     and coalesce(private.tel10(a.phone)<>private.tel10(tel),true)))
$$;

-- Primera recomendación válida de un aviso no rechazado, por mail o WhatsApp.
create function private.listing_code(mail text, phone text) returns text
language sql stable set search_path='' as $$
 select private.usable_code(f.referral_code,mail,phone) from public.free_listings f
 where f.referral_code is not null and f.status<>'rechazado'
   and (lower(f.email)=lower(trim(mail)) or private.tel10(f.profile->>'whatsapp')=private.tel10(phone))
   and private.usable_code(f.referral_code,mail,phone) is not null
 order by f.created_at,f.slug limit 1
$$;

-- El código llega del formulario (payload.ref) o del WhatsApp que ya lo había mandado.
create function private.listing_referral() returns trigger language plpgsql security definer set search_path='' as $$
declare tel text:=new.profile->>'whatsapp';
begin
 new.referral_code:=coalesce(
   private.listing_code(new.email,tel),
   (select private.usable_code(l.codigo_referido,new.email,tel) from public.leads l
     where private.tel10(l.whatsapp)=private.tel10(tel) and l.codigo_referido is not null
     order by l.created_at,l.id limit 1),
   private.usable_code(new.referral_code,new.email,tel));
 return new;
end $$;
create trigger listing_referral before insert on public.free_listings
 for each row execute function private.listing_referral();

create or replace function public.free_owner(op text, digest text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row_data public.free_listings; consent timestamptz:=case when payload->'news'='true' then now() end;
begin
 if op='create' then
   insert into public.free_listings(slug,token_hash,email,profile,news_at,news_version,referral_code)
   values(payload->>'slug',digest,payload->>'email',payload->'profile',consent,case when consent is not null then '1' end,
     private.usable_code(payload->>'ref',payload->>'email',payload->'profile'->>'whatsapp'))
   returning * into row_data;
 elsif op='edit' then
   update public.free_listings set profile=payload->'profile',email=payload->>'email',status='pendiente',
     updated_at=now(),contact_at=now(),contact_version='1',news_at=consent,news_version=case when consent is not null then '1' end
   where token_hash=digest and status<>'baja' returning * into row_data;
 elsif op='remove' then
   update public.free_listings set status='baja',updated_at=now(),news_at=null,news_version=null
   where token_hash=digest returning * into row_data;
 elsif op='read' then
   select * into row_data from public.free_listings where token_hash=digest;
 end if;
 if row_data.slug is not null then return private.free_detail(row_data); end if;
 return null;
end $$;

-- WhatsApp: el link del embajador escribe «Código de recomendación: X».
create function private.message_referral() returns trigger language plpgsql security definer set search_path='' as $$
declare found_code text;
begin
 found_code:=substring(new.texto from '(?i)c[oó]digo de recomendaci[oó]n:?\s*([A-Za-z0-9_-]{3,40})');
 if found_code is null then return null; end if;
 update public.leads l set codigo_referido=private.usable_code(found_code,l.email,l.whatsapp)
 where l.id=new.lead_id and l.codigo_referido is null
   and private.usable_code(found_code,l.email,l.whatsapp) is not null;
 return null;
end $$;
create trigger message_referral after insert on public.lead_mensajes
 for each row when (new.autor='lead') execute function private.message_referral();

-- Si la recomendación solo consta en el directorio, se aplica al dar de alta.
-- Nunca frena el alta: ante un autorreferido queda la prueba estándar.
create function private.apply_listing_code(p uuid, mail text, phone text) returns void
language plpgsql set search_path='' as $$
declare ref text:=private.listing_code(mail,phone);
begin
 if ref is null or exists(select from public.referrals where referred_property_id=p) then return; end if;
 begin
   perform private.attach_ref(p,ref,'link',false);
 exception when sqlstate '22023' then null;
 end;
end $$;

-- Registro web y alojamientos creados por el bot: mismo criterio de primera recomendación.
create or replace function private.request_first_code() returns trigger language plpgsql security definer set search_path='' as $$
declare tel text:='+'||regexp_replace(new.phone,'[^0-9]','','g'); c public.referral_codes; first_code uuid; new_code text;
begin
 perform pg_advisory_xact_lock(871245);
 select r.code_id into first_code from private.referral_requests r
 where r.email=new.email and r.code_id is not null order by r.created_at,r.id limit 1;
 select x.* into c from public.referral_codes x where x.id=coalesce(
   (select k.id from public.leads l join public.referral_codes k on k.code=l.codigo_referido where l.whatsapp=tel),
   first_code,
   (select k.id from public.referral_codes k where k.code=private.listing_code(new.email,tel)),new.code_id);
 if c.id is null then return new; end if;
 if tel!~'^\+[1-9][0-9]{7,14}$' or not private.valid_code(c) then raise invalid_parameter_value; end if;
 if exists(select from public.ambassadors a where a.id=c.ambassador_id and
   (a.email=new.email or regexp_replace(a.phone,'[^0-9]','','g')=substr(tel,2)))
 or exists(select from public.properties p join public.organizations o on o.id=p.organization_id
   where p.id=c.property_id and lower(o.billing_email)=new.email)
 or exists(select from public.members m join auth.users u on u.id=m.user_id where m.property_id=c.property_id
   and m.role='owner' and lower(u.email)=new.email) then raise invalid_parameter_value; end if;
 insert into public.leads(whatsapp,email,nombre_alojamiento,origen,codigo_referido)
 values(tel,new.email,new.name,'referido',c.code)
 on conflict(whatsapp) do update set codigo_referido=coalesce(public.leads.codigo_referido,excluded.codigo_referido)
 returning codigo_referido into strict new_code;
 select id into strict new.code_id from public.referral_codes where code=new_code;
 return new;
end $$;

create or replace function private.publish_referral() returns trigger language plpgsql security definer set search_path='' as $$
declare ref text; old_exp timestamptz; mail text; tel text;
begin
 select l.codigo_referido into ref from public.leads l
 join public.referral_codes c on c.code=l.codigo_referido and private.valid_code(c)
 where l.property_id=new.id order by l.created_at,l.id limit 1;
 if ref is null then
   select o.billing_email into mail from public.organizations o where o.property_id=new.id;
   select l.whatsapp into tel from public.leads l where l.property_id=new.id order by l.created_at,l.id limit 1;
   ref:=private.listing_code(mail,tel);
 end if;
 if ref is not null and not exists(select from public.referrals where referred_property_id=new.id) then
   select expires_at into old_exp from public.organizations where property_id=new.id;
   begin
     perform private.attach_ref(new.id,ref,'link',false);
   exception when sqlstate '22023' then return new;
   end;
   update public.organizations o set expires_at=old_exp + make_interval(days=>r.trial_days-15),
     founder_until=case when o.founder_until is not null then old_exp + make_interval(days=>r.trial_days-15)+interval '12 months' end
   from public.referrals r where r.referred_property_id=new.id and o.property_id=new.id;
   update public.leads l set trial_fin=l.trial_inicio+r.trial_days from public.referrals r
     where r.referred_property_id=new.id and l.property_id=new.id and l.trial_inicio is not null;
 end if;
 return new;
end $$;

alter function public.platform_admin(text,uuid,jsonb) rename to platform_without_listing;
revoke execute on function public.platform_without_listing(text,uuid,jsonb) from public,anon,authenticated;
create function public.platform_admin(op text,p uuid,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare res jsonb; new_id uuid;
begin
 res:=public.platform_without_listing(op,p,payload);
 if op in ('create','activate') then
   new_id:=(res#>>'{}')::uuid;
   perform private.apply_listing_code(new_id,payload->>'email',coalesce(nullif(payload->>'phone',''),
     (select r.phone from private.referral_requests r where r.property_id=new_id limit 1)));
 end if;
 return res;
end $$;
revoke execute on function public.platform_admin(text,uuid,jsonb) from public,anon;
grant execute on function public.platform_admin(text,uuid,jsonb) to authenticated;

-- Avisos que trajo el embajador conectado. Sin datos de contacto del dueño.
create function public.referral_listings() returns jsonb
language sql stable security definer set search_path='' as $$
 with mine as (
   select c.id,c.code from public.referral_codes c join public.ambassadors a on a.id=c.ambassador_id
   where a.user_id=auth.uid() and a.active
 )
 select coalesce(jsonb_agg(jsonb_build_object(
   'slug',f.slug,'name',f.profile->>'name','locality',f.profile->>'locality','status',f.status,'code',m.code,
   'plan',(select case when o.expires_at<=now() or o.subscription_status not in ('active','trial') then 'Baja'
       when o.subscription_status='trial' then 'Prueba' else 'Activo' end
     from public.referrals r join public.properties p on p.id=r.referred_property_id
     join public.organizations o on o.id=p.organization_id
     where r.code_id=m.id and (lower(o.billing_email)=lower(f.email)
       or exists(select from public.leads l where l.property_id=p.id
         and private.tel10(l.whatsapp)=private.tel10(f.profile->>'whatsapp')))
     order by r.attributed_at limit 1)
 ) order by f.created_at desc,f.slug),'[]')
 from public.free_listings f join mine m on m.code=f.referral_code
$$;
revoke all on function public.referral_listings() from public,anon;
grant execute on function public.referral_listings() to authenticated;

revoke all on function private.tel10(text),private.usable_code(text,text,text),private.listing_code(text,text),
 private.listing_referral(),private.message_referral(),private.apply_listing_code(uuid,text,text) from public,anon,authenticated;
