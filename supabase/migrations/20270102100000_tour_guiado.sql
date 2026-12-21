-- El recorrido pertenece a la cuenta, aunque administre varios alojamientos.
create table public.panel_tour (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 paso text not null check (paso in ('calendario','reservas','tarifas','publicar','saltar','fin')),
 visto_at timestamptz not null default now(),
 primary key(user_id,paso)
);
alter table public.panel_tour enable row level security;
revoke all on public.panel_tour from public,anon,authenticated;
grant select,insert(paso) on public.panel_tour to authenticated;
create policy tour_propio on public.panel_tour for select to authenticated using (user_id=(select auth.uid()));
create policy tour_marcar on public.panel_tour for insert to authenticated with check (user_id=(select auth.uid()));

create function public.panel_guia(marca text) returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 if marca<>'' then
   insert into public.panel_tour(paso) values(marca) on conflict do nothing;
 end if;
 return (select coalesce(jsonb_agg(paso),'[]') from public.panel_tour where user_id=auth.uid());
end $$;

-- Solo indicadores. No exponer datos bancarios ni credenciales de Mercado Pago.
create function public.panel_arranque(p uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'perfil',coalesce(trim(a.name)<>'' and trim(a.description)<>'',false),
  'ubicacion',coalesce(trim(a.location)<>'',false),
  'tipos',coalesce((select bool_and(coalesce(t.base_price,0)>0) from public.unit_types t where t.property_id=a.id),false),
  'unidades',exists(select from public.units u where u.property_id=a.id),
  'fotos',exists(select from unnest(a.gallery) f where trim(f)<>''),
  'cobro',a.deposit_percent>0 and (coalesce(trim(a.bank_details->>'alias'),'')<>''
    or coalesce(trim(a.bank_details->>'cbu'),'')<>'' or
    (private.is_pro(a.id) and exists(select from public.mp_accounts m where m.property_id=a.id))),
  'politicas',coalesce(trim(a.policies)<>'',false),
  'publicado',a.status='active')
 from public.properties a where a.id=p and private.staff(a.id)='owner'
$$;
revoke all on function public.panel_guia(text),public.panel_arranque(uuid) from public,anon;
grant execute on function public.panel_guia(text),public.panel_arranque(uuid) to authenticated;
