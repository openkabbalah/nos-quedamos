alter table public.properties add column custom_domain text, add column mp_account text;
alter table public.guests add column preferences text;

create table public.team_invites (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  email text not null check(email=lower(trim(email)) and email like '%@%.%'),
  role public.staff_role not null,
  expires_at timestamptz not null default now()+interval '7 days',
  unique(property_id,email)
);
alter table public.team_invites enable row level security;
revoke all on public.team_invites from public,anon,authenticated;
grant select on public.team_invites to authenticated;
create policy owners on public.team_invites for select to authenticated using(private.staff(property_id)='owner' or private.is_admin());

-- La identidad se obtiene de Auth, nunca del formulario ni de user_metadata.
create function public.accept_team() returns void language plpgsql security definer set search_path='' as $$
begin
  with accepted as (
    delete from public.team_invites i using auth.users u
    where u.id=auth.uid() and u.email_confirmed_at is not null
      and lower(u.email)=i.email and i.expires_at>now()
    returning i.property_id,i.role
  )
  insert into public.members(property_id,user_id,role)
    select property_id,auth.uid(),role from accepted on conflict do nothing;
end;
$$;

create function private.require_owner(p uuid) returns void language plpgsql stable set search_path='' as $$
begin
  if not private.is_admin() and private.staff(p) is distinct from 'owner' then
    raise insufficient_privilege;
  end if;
end;
$$;

create function public.panel_settings(p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  result jsonb;
  t text;
  rows_json jsonb;
begin
  perform private.require_owner(p);
  select jsonb_build_object('properties',jsonb_build_array(to_jsonb(a)),
    'members',(select jsonb_agg(jsonb_build_object('id',m.id,'email',u.email,'role',m.role,
      'self',m.user_id=auth.uid()) order by u.email)
      from public.members m join auth.users u on m.user_id=u.id where m.property_id=p))
    into result from public.properties a where a.id=p;
  foreach t in array array['unit_types','units','seasons','promotions','coupons','extras',
      'extra_slots','message_templates','team_invites','holidays'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(a) order by a.id),''[]'') from public.%I a where property_id=$1',t)
      into rows_json using p;
    result:=result||jsonb_build_object(t,rows_json);
  end loop;
  return result;
end;
$$;

-- Solo se aceptan columnas editables de cada formulario. No se copian ids, contadores ni roles internos.
create function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare
  allowed text;
  cols text;
  vals text;
  t text:=section;
  d1 date;
  d2 date;
  plan uuid;
  n integer:=1;
  prefix text;
  typ uuid;
  affected integer;
begin
  if section='guests' then
    perform private.require_calendar(p);
    if removing or item is null then raise insufficient_privilege; end if;
  else
    perform private.require_owner(p);
  end if;
  case section
    when 'guests' then allowed:='notes preferences';
    when 'properties' then allowed:='name slug location description check_in check_out late_checkout breakfast pets_policy max_pets pet_fee pet_per_night policies privacy considerations min_advance_days gallery video_url';
    when 'integration' then t:='properties'; allowed:='custom_domain logo_url brand_color';
    when 'payment' then t:='properties'; allowed:='deposit_percent hold_minutes bank_details whatsapp mp_account';
    when 'unit_types' then allowed:='name capacity beds photos description amenities base_price weekend_price included_guests extra_guest_price';
    when 'units' then allowed:='unit_type_id name sort_order';
    when 'seasons' then allowed:='name unit_type_id starts_on ends_on price min_nights arrival_days';
    when 'holidays' then allowed:='day name long_weekend';
    when 'promotions' then allowed:='kind name percent amount conditions active';
    when 'coupons' then
      allowed:='code percent amount valid_from valid_until travel_from travel_until max_uses max_per_guest minimum_amount stackable unit_type_ids';
      if not removing then
        if item is null then n:=coalesce((fields->>'batch')::int,1); end if;
        prefix:=upper(trim(fields->>'code'));
        if n not between 1 and 200 or nullif(prefix,'') is null then raise invalid_parameter_value; end if;
        if exists(select from jsonb_array_elements_text(nullif(fields->'unit_type_ids','null')) v
          where not exists(select from public.unit_types where id=v::uuid and property_id=p))
          then raise invalid_parameter_value; end if;
      end if;
    when 'extras' then allowed:='name kind price capacity';
    when 'extra_slots' then
      allowed:='extra_id starts_at capacity';
      if exists(select from public.extra_slots where id=item and property_id=p and occupied>0)
        then raise invalid_parameter_value; end if;
    when 'message_templates' then allowed:='event channel body';
    when 'team_invites' then
      if not removing then
        insert into public.team_invites(property_id,email,role)
        values(p,lower(trim(fields->>'email')),(fields->>'role')::public.staff_role)
        on conflict(property_id,email) do update set role=excluded.role,expires_at=excluded.expires_at;
        return;
      end if;
    when 'members' then
      allowed:='role';
      if item is null or exists(select from public.members where id=item and user_id=auth.uid())
        then raise insufficient_privilege; end if;
    when 'rates' then
      d1:=(fields->>'starts_on')::date;
      d2:=(fields->>'ends_on')::date;
      if d2-d1 not between 0 and 730 or d1 is null or d2 is null then raise invalid_parameter_value; end if;
      perform from public.properties where id=p for update;
      plan:=private.panel_plan(p);
      if plan is null then
        insert into public.rate_plans(property_id,name) values(p,'Directa') returning id into plan;
      end if;
      for typ in select id from public.unit_types where property_id=p
          and (fields->>'unit_type_id' is null or id=(fields->>'unit_type_id')::uuid) loop
        if fields->>'reset'='true' then
          delete from public.rates where property_id=p and rate_plan_id=plan and unit_type_id=typ and day between d1 and d2;
        else
          insert into public.rates(property_id,rate_plan_id,unit_type_id,day,price,min_nights,closed,closed_arrival,closed_departure)
            select p,plan,typ,d1+i,(fields->>'price')::bigint,(fields->>'min_nights')::int,
              (fields->>'closed')::boolean,(fields->>'closed_arrival')::boolean,(fields->>'closed_departure')::boolean
              from generate_series(0,d2-d1) i
          on conflict(property_id,rate_plan_id,unit_type_id,day) do update set price=excluded.price,
            min_nights=excluded.min_nights,closed=excluded.closed,closed_arrival=excluded.closed_arrival,
            closed_departure=excluded.closed_departure;
        end if;
      end loop;
      if not found then raise invalid_parameter_value; end if;
      return;
    else raise invalid_parameter_value;
  end case;
  if t='properties' and (removing or item is distinct from p) then raise insufficient_privilege; end if;
  if removing then
    execute format('delete from public.%I where property_id=$1 and id=$2',t) using p,item;
  else
    select string_agg(format('%I',k),','),string_agg(format('x.%I',k),',')
      into cols,vals from unnest(string_to_array(allowed,' ')) k where fields ? k;
    if cols is null then raise invalid_parameter_value; end if;
    if item is null then
      for i in 1..n loop
        if t='coupons' then
          fields:=fields||jsonb_build_object('code',prefix||case when n>1 then '-'||upper(left(gen_random_uuid()::text,8)) else '' end);
        end if;
        execute format('insert into public.%I(property_id,%s) select $1,%s from jsonb_populate_record(null::public.%I,$2) x',
          t,cols,vals,t) using p,fields;
      end loop;
      return;
    end if;
    execute format('update public.%I a set (%s)=row(%s) from jsonb_populate_record(null::public.%I,$3) x where a.property_id=$1 and a.id=$2',
      t,cols,vals,t) using p,item,fields;
  end if;
  get diagnostics affected=row_count;
  if affected<>1 then raise insufficient_privilege; end if;
end;
$$;
revoke execute on function private.require_owner(uuid),public.accept_team(),public.panel_settings(uuid),
  public.save_setting(uuid,text,uuid,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.accept_team(),public.panel_settings(uuid),
  public.save_setting(uuid,text,uuid,jsonb,boolean) to authenticated;
