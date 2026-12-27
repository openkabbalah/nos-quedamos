-- Avisos independientes del inventario y las reservas.
create table public.free_listings (
 slug text primary key,
 token_hash text unique not null check(token_hash ~ '^[0-9a-f]{64}$'),
 status text not null default 'pendiente' check(status in ('borrador','pendiente','publicado','rechazado','baja')),
 updated_at timestamptz not null default now(),
 email text not null,
 contact_at timestamptz not null default now(), contact_version text not null default '1',
 news_at timestamptz, news_version text,
 check ((news_at is null)=(news_version is null)),
 -- Sólo los campos públicos validados por la acción del servidor.
 profile jsonb not null check (profile ?& array['name','locality','province','whatsapp','capacity','photos','amenities']
   and (profile->>'capacity')::int between 1 and 100
   and (profile->>'price')::bigint>0 and jsonb_typeof(profile->'photos')='array'
   and jsonb_array_length(profile->'photos')<=10)
);
create index free_status on public.free_listings(status,updated_at desc);
create table public.free_clicks (
 slug text references public.free_listings not null, month date not null, fingerprint text not null,
 primary key(slug,month,fingerprint)
);
create table public.free_limits (bucket text primary key, expires timestamptz not null, hits int not null);
alter table public.free_listings enable row level security;
alter table public.free_clicks enable row level security;
alter table public.free_limits enable row level security;
revoke all on public.free_listings,public.free_clicks,public.free_limits from public,anon,authenticated,service_role;

create function private.free_month() returns date language sql stable set search_path='' as $$
 select date_trunc('month',now() at time zone 'America/Argentina/Cordoba')::date
$$;
create function private.free_detail(l public.free_listings) returns jsonb language sql stable set search_path='' as $$
 select (to_jsonb(l)-'token_hash') || jsonb_build_object('clicks',
   (select count(*) from public.free_clicks c where c.slug=l.slug and c.month=private.free_month()))
$$;
revoke all on function private.free_detail(public.free_listings),private.free_month() from public,anon,authenticated;

-- Se reserva cupo antes de subir archivos. El contador por clave se recicla cada hora.
create function public.free_limit(ip text, phone text) returns boolean language plpgsql security definer set search_path='' as $$
declare k text; n int;
begin
 foreach k in array array['ip:'||ip,'tel:'||phone] loop
   insert into public.free_limits as r values(k,now()+interval '1 hour',1)
   on conflict(bucket) do update set hits=case when r.expires<=now() then 1 else r.hits+1 end,
    expires=case when r.expires<=now() then excluded.expires else r.expires end returning hits into n;
   if n>(case when k like 'ip:%' then 20 else 6 end) then return false; end if;
 end loop;
 return true;
end $$;

create function public.free_owner(op text, digest text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row_data public.free_listings; consent timestamptz:=case when payload->'news'='true' then now() end;
begin
 if op='create' then
   insert into public.free_listings(slug,token_hash,email,profile,news_at,news_version)
   values(payload->>'slug',digest,payload->>'email',payload->'profile',consent,case when consent is not null then '1' end)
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

create function public.free_moderate(action text, target text, page_no int, reviewed timestamptz) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 if action='list' then
   return (select coalesce(jsonb_agg(private.free_detail(x)),'[]') from (
    select * from public.free_listings order by (status='pendiente') desc,updated_at desc,slug
    limit 12 offset greatest(0,page_no-1)::bigint*12) x);
 end if;
 update public.free_listings set status=action,updated_at=now(),
 news_at=case when action<>'baja' then news_at end,news_version=case when action<>'baja' then news_version end
 where slug=target and updated_at=reviewed and (action='baja' or (status='pendiente' and action in ('publicado','rechazado')));
 return to_jsonb(found);
end $$;

create function public.free_public(target text, visitor text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 select profile into result from public.free_listings where slug=target and status='publicado';
 if visitor is not null and result is not null then
  insert into public.free_clicks values(target,private.free_month(),visitor) on conflict do nothing;
 end if;
 return result;
end $$;
create function public.free_directory(filters jsonb, skip_rows bigint, take_rows int) returns jsonb
language sql stable security definer set search_path='' as $$
 with matches as (
 select slug, profile p,(profile->>'price')::bigint price from public.free_listings
 where status='publicado'
 and strpos(private.directory_text(profile->>'name'),private.directory_text(filters->>'nombre'))>0
 and strpos(private.directory_text(concat_ws(' ',profile->>'locality',profile->>'province')),private.directory_text(filters->>'zona'))>0
 and (profile->>'capacity')::int>=coalesce((filters->>'personas')::int,1)
 and (filters->>'precio' is null or (profile->>'price')::bigint <= (filters->>'precio')::bigint*100)
 and (filters->>'mascotas' is distinct from '1' or profile->'pets'='true')
 and profile->'amenities' @> coalesce(filters->'servicios','[]')
 ), page as (
 select * from matches order by
 case when filters->>'orden'='asc' then price end nulls last,
 case when filters->>'orden'='desc' then price end desc nulls last,p->>'name',slug
 limit least(12,take_rows) offset skip_rows
 )
 select jsonb_build_object('total',(select count(*) from matches),'items',coalesce(jsonb_agg(jsonb_build_object(
 'free',true,'name',p->>'name','slug',slug,'locality',p->>'locality','province',p->>'province',
 'capacity',p->'capacity','price',price::text,'photo',p->'photos'->>0,'amenities',p->'amenities',
 'max_pets',case when p->'pets'='true' then 1 else 0 end)),'[]')) from page
$$;
create function public.free_slugs() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(slug),'[]') from (select slug from public.free_listings where status='publicado' order by slug limit 49000) s
$$;
revoke all on function public.free_limit(text,text),public.free_owner(text,text,jsonb),public.free_moderate(text,text,int,timestamptz),
 public.free_public(text,text),public.free_directory(jsonb,bigint,int),public.free_slugs() from public,anon,authenticated;
grant execute on function public.free_moderate(text,text,int,timestamptz) to authenticated;
grant execute on function public.free_limit(text,text),public.free_owner(text,text,jsonb),
 public.free_public(text,text),public.free_directory(jsonb,bigint,int),public.free_slugs() to service_role;
